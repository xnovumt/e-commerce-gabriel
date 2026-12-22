import { EDITORIAL_CHAPTERS, resolveVideoKind, type EditorialChapter } from '../data/stories';
import { getActiveLanguage, t } from '../lib/i18n';

const modal = document.getElementById('story-modal');
const scrim = document.getElementById('story-modal-scrim');
const closeBtn = document.getElementById('story-modal-close');
const metaEl = document.getElementById('story-modal-meta');
const titleEl = document.getElementById('story-modal-title');
const bodyEl = document.getElementById('story-modal-body');

let activeChapter: EditorialChapter | null = null;

function renderModal(chapter: EditorialChapter): void {
  if (!metaEl || !titleEl || !bodyEl) return;
  const lang = getActiveLanguage();

  metaEl.textContent = `${chapter.code} · ${chapter.duration} · ${chapter.location}`;
  titleEl.textContent = t(lang, chapter.titleKey);

  const kind = resolveVideoKind(chapter.videoUrl);
  if (kind === 'mp4') {
    bodyEl.innerHTML = `<video src="${chapter.videoUrl}" controls playsinline class="w-full aspect-video bg-black"></video>`;
    return;
  }
  if (kind === 'embed') {
    bodyEl.innerHTML = `<iframe src="${chapter.videoUrl}" title="${t(lang, chapter.titleKey)}" class="w-full aspect-video bg-black" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    return;
  }

  bodyEl.innerHTML = `
    <div class="relative aspect-video bg-[#1f150e] flex flex-col justify-end p-6 sm:p-8 overflow-hidden">
      <img src="${chapter.poster}" alt="${chapter.location}" class="absolute inset-0 w-full h-full object-cover opacity-35" />
      <div class="absolute inset-0 bg-gradient-to-t from-[#1f150e] via-[#1f150e]/70 to-transparent"></div>
      <div class="relative z-10 max-w-xl space-y-2.5">
        <span class="inline-block px-3 py-1 rounded-full bg-[#d8a466] text-[#2b1d14] text-[10px] font-extrabold uppercase tracking-wider">
          ${t(lang, 'origen.media.inProductionBadge')}
        </span>
        <p class="text-sm sm:text-base text-[#f5eadb] leading-relaxed">
          ${t(lang, chapter.summaryKey)}
        </p>
        <p class="text-xs text-[#d6c3ac] leading-relaxed">
          <strong class="text-[#d8a466]">${t(lang, 'origen.media.directionLabel')}:</strong>
          ${t(lang, chapter.approachKey)}
        </p>
      </div>
    </div>
  `;
}

function openModal(id: string): void {
  const chapter = EDITORIAL_CHAPTERS.find((c) => c.id === id);
  if (!chapter || !modal) return;
  activeChapter = chapter;
  renderModal(chapter);
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeModal(): void {
  if (!modal || !bodyEl) return;
  activeChapter = null;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  bodyEl.innerHTML = '';
}

document.querySelectorAll<HTMLButtonElement>('[data-open-chapter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.openChapter;
    if (id) openModal(id);
  });
});

closeBtn?.addEventListener('click', closeModal);
scrim?.addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activeChapter) closeModal();
});
window.addEventListener('ot:lang-change', () => {
  if (activeChapter) renderModal(activeChapter);
});
