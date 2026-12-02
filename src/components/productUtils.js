// Словарь для перевода кодов категорий в человекочитаемый вид
export const CATEGORY_LABELS = {
  LIGHTING: 'Световое оборудование',
  SOUND: 'Звуковое оборудование',
  PHOTO_VIDEO: 'Фото- и видеотехника',
  SPECIAL_EFFECTS: 'Оборудование для спецэффектов',
  POWER: 'Электропитание',
  STAGE_PROJECTION: 'Сценическое и проекционное оборудование',
  EVENT_FURNITURE: 'Мебель и оборудование для мероприятий',
  OTHER: 'Другое',
};

// SVG-заглушка (чтобы не зависеть от внешних картинок)
export const ImagePlaceholder = () => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', color: '#64748b' }}>
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
    <span style={{ marginTop: '8px', fontSize: '14px' }}>Фото недоступно</span>
  </div>
);