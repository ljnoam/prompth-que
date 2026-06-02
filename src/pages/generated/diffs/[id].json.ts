import type { APIRoute, GetStaticPaths } from 'astro';
import type { DiffFile } from '../../../types/git';

const diffModules = import.meta.glob('../../../generated/diffs/*.json', { eager: true, import: 'default' });

export const getStaticPaths: GetStaticPaths = () =>
  Object.values(diffModules).map((diffFile) => {
    const data = diffFile as DiffFile;
    return {
      params: { id: data.contentId },
      props: { data }
    };
  });

export const GET: APIRoute = ({ props }) =>
  new Response(JSON.stringify(props.data), {
    headers: {
      'content-type': 'application/json'
    }
  });
