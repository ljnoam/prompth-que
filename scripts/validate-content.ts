import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDocument } from 'yaml';
import { z } from 'zod';
import { collectionSchema, reuseAssetSchema, roleSchema } from '../schemas/content';

type ContentKind = 'asset' | 'role' | 'collection';
type AssetType = 'prompt' | 'rule' | 'skill';

interface ContentGroup {
  directory: string;
  kind: ContentKind;
  schema: z.ZodTypeAny;
  expectedType?: AssetType;
}

interface ParsedFrontmatter {
  data: unknown;
  errors: string[];
}

interface ValidContentFile {
  filePath: string;
  group: ContentGroup;
  data: Record<string, unknown>;
}

const projectRoot = path.resolve(fileURLToPath(import.meta.url), '..', '..');

const contentGroups: ContentGroup[] = [
  { directory: 'content/prompts', kind: 'asset', schema: reuseAssetSchema, expectedType: 'prompt' },
  { directory: 'content/rules', kind: 'asset', schema: reuseAssetSchema, expectedType: 'rule' },
  { directory: 'content/skills', kind: 'asset', schema: reuseAssetSchema, expectedType: 'skill' },
  { directory: 'content/roles', kind: 'role', schema: roleSchema },
  { directory: 'content/collections', kind: 'collection', schema: collectionSchema }
];

const frontmatterPattern = /^---\r?\n([\s\S]*?)\r?\n---/;

const readMarkdownFiles = async (directory: string): Promise<string[]> => {
  const absoluteDirectory = path.join(projectRoot, directory);
  const entries = await readdir(absoluteDirectory, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.mdx')))
    .map((entry) => path.join(absoluteDirectory, entry.name));
};

const parseFile = async (filePath: string): Promise<ParsedFrontmatter> => {
  const markdown = await readFile(filePath, 'utf8');
  const match = frontmatterPattern.exec(markdown);

  if (!match) {
    return {
      data: {},
      errors: [`${filePath}: missing YAML frontmatter block.`]
    };
  }

  const document = parseDocument(match[1]);

  return {
    data: document.toJSON(),
    errors: document.errors.map((error) => `${filePath}: invalid YAML frontmatter. ${error.message}`)
  };
};

const validateSchema = (filePath: string, schema: z.ZodTypeAny, data: unknown): string[] => {
  const result = schema.safeParse(data);

  if (result.success) {
    return [];
  }

  return result.error.issues.map((issue) => `${filePath}: ${issue.path.join('.')} ${issue.message}`);
};

const collectFiles = async (): Promise<{ errors: string[]; files: ValidContentFile[] }> => {
  const errors: string[] = [];
  const files: ValidContentFile[] = [];

  for (const group of contentGroups) {
    const filePaths = await readMarkdownFiles(group.directory);

    for (const filePath of filePaths) {
      const parsed = await parseFile(filePath);
      errors.push(...parsed.errors);
      errors.push(...validateSchema(filePath, group.schema, parsed.data));

      const parsedData = parsed.data;

      if (
        group.expectedType &&
        typeof parsedData === 'object' &&
        parsedData !== null &&
        'type' in parsedData &&
        parsedData.type !== group.expectedType
      ) {
        errors.push(`${filePath}: type must be "${group.expectedType}" for files in ${group.directory}.`);
      }

      files.push({ filePath, group, data: parsed.data as Record<string, unknown> });
    }
  }

  return { errors, files };
};

const validateUniqueIds = (files: ValidContentFile[]): { errors: string[]; allIds: Map<string, string> } => {
  const errors: string[] = [];
  const allIds = new Map<string, string>();

  for (const file of files) {
    const id = file.data.id;

    if (typeof id !== 'string') {
      continue;
    }

    const existing = allIds.get(id);
    if (existing) {
      errors.push(`${file.filePath}: duplicate id "${id}" also found in ${existing}.`);
    } else {
      allIds.set(id, file.filePath);
    }
  }

  return { errors, allIds };
};

const validateReferences = (files: ValidContentFile[], allIds: Map<string, string>): string[] => {
  const errors: string[] = [];
  const assetIds = new Set(
    files
      .filter((file) => file.group.kind === 'asset' && typeof file.data.id === 'string')
      .map((file) => String(file.data.id))
  );

  for (const file of files) {
    const relatedItems = file.data.relatedItems;

    if (Array.isArray(relatedItems)) {
      for (const id of relatedItems) {
        if (!allIds.has(String(id))) {
          errors.push(`${file.filePath}: relatedItems references unknown id "${id}".`);
        }
      }
    }

    if (file.group.kind !== 'collection') {
      continue;
    }

    const items = file.data.items;

    if (!Array.isArray(items)) {
      continue;
    }

    for (const id of items) {
      if (!assetIds.has(String(id))) {
        errors.push(`${file.filePath}: items references unknown asset id "${id}".`);
      }
    }
  }

  return errors;
};

const main = async (): Promise<void> => {
  const collected = await collectFiles();
  const unique = validateUniqueIds(collected.files);
  const referenceErrors = validateReferences(collected.files, unique.allIds);
  const errors = [...collected.errors, ...unique.errors, ...referenceErrors];

  if (errors.length > 0) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
    return;
  }

  console.log(`Validated ${collected.files.length} content files and ${unique.allIds.size} unique IDs.`);
};

await main();
