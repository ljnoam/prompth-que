const parseRange = (value: string): number | undefined => (value === 'all' ? undefined : Number(value));

const isWithinRange = (dateValue: string, days?: number): boolean => {
  if (!days) {
    return true;
  }

  const date = new Date(dateValue);
  const cutoff = new Date();
  const dateNum = date.getTime();
  cutoff.setDate(cutoff.getDate() - days);

  return dateNum >= cutoff.getTime();
};

const applyFilters = (root: HTMLElement): void => {
  const type = root.querySelector<HTMLSelectElement>('[data-activity-filter="type"]')?.value ?? 'all';
  const author = root.querySelector<HTMLSelectElement>('[data-activity-filter="author"]')?.value ?? 'all';
  const range = parseRange(root.querySelector<HTMLSelectElement>('[data-activity-filter="range"]')?.value ?? '30');
  let visibleCount = 0;

  for (const event of root.querySelectorAll<HTMLElement>('[data-activity-event]')) {
    const matchesType = type === 'all' || event.dataset.type === type;
    const matchesAuthor = author === 'all' || event.dataset.author === author;
    const matchesRange = isWithinRange(event.dataset.date ?? '', range);
    const visible = matchesType && matchesAuthor && matchesRange;

    event.hidden = !visible;
    event.classList.toggle('hidden', !visible);
    if (visible) visibleCount += 1;
  }

  for (const group of root.querySelectorAll<HTMLElement>('[data-activity-group]')) {
    const hasVisibleEvents = [...group.querySelectorAll<HTMLElement>('[data-activity-event]')].some((event) => !event.hidden);
    group.hidden = !hasVisibleEvents;
    group.classList.toggle('hidden', !hasVisibleEvents);
  }

  const empty = root.querySelector<HTMLElement>('[data-activity-empty]');
  if (empty) {
    empty.hidden = visibleCount > 0;
    empty.classList.toggle('hidden', visibleCount > 0);
  }
};

const initActivity = (root: HTMLElement): void => {
  if (root.dataset.activityReady === 'true') {
    return;
  }

  root.dataset.activityReady = 'true';

  for (const filter of root.querySelectorAll<HTMLSelectElement>('[data-activity-filter]')) {
    filter.addEventListener('change', () => applyFilters(root));
  }

  applyFilters(root);
};

const init = (): void => {
  for (const root of document.querySelectorAll<HTMLElement>('[data-activity-root]')) {
    initActivity(root);
  }
};

document.addEventListener('DOMContentLoaded', init);
document.addEventListener('astro:page-load', init);
