import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api, { apiError } from '../api';
import { CATEGORY_LABELS, ImagePlaceholder } from './productUtils';
import styles from './CSS/AddEquipmentPage.module.css';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PRICE_PER_DAY = 1_000_000_000;
const PHOTO_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

export default function AddEquipmentPage() {
  const [params] = useSearchParams();
  const editId = params.get('edit');
  return <EquipmentForm key={editId || 'create'} editId={editId} />;
}

function EquipmentForm({ editId }) {
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(!editId);
  const [additionalPhotos, setAdditionalPhotos] = useState([]);
  const [existingPhotos, setExistingPhotos] = useState([]);
  useEffect(() => {
    if (!editId) return;
    const controller = new AbortController();
    api.get('/api/equipment/my', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      const item = data.find(item => String(item.id) === editId);
      if (!item) { setServerError('Оборудование не найдено.'); return; }
      setValues({ title: item.title, description: item.description || '', pricePerDay: String(item.pricePerDay), category: item.category });
      setExistingPhotos(item.additionalPhotoUrls || []);
      setLoaded(true);
    }).catch(error => { if (!controller.signal.aborted) setServerError(apiError(error, 'Не удалось загрузить оборудование.')); });
    return () => controller.abort();
  }, [editId]);
  const [values, setValues] = useState({ title: '', description: '', pricePerDay: '', category: '' });
  const [image, setImage] = useState(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [errors, setErrors] = useState(/** @type {Record<string, string>} */ ({}));
  const [failedUrl, setFailedUrl] = useState('');
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!image || image.size > MAX_PHOTO_BYTES || !PHOTO_EXTENSIONS.test(image.name)) {
      setPhotoUrl('');
      return;
    }

    const url = URL.createObjectURL(image);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  function handleChange({ target: { name, value } }) {
    setValues(previous => ({ ...previous, [name]: value }));
    setErrors(previous => ({ ...previous, [name]: '' }));
    setServerError('');
  }

  function handlePhotoChange(event) {
    setImage(event.currentTarget.files?.[0] ?? null);
    setErrors(previous => ({ ...previous, image: '' }));
    setServerError('');
    setFailedUrl('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting || !loaded) return;

    const title = values.title.trim();
    const description = values.description.trim();
    const pricePerDay = Number(values.pricePerDay);
    const { category } = values;
    /** @type {Record<string, string>} */
    const fieldErrors = {};
    if (!title) fieldErrors.title = 'Введите название.';
    if (!description) fieldErrors.description = 'Добавьте описание.';
    if (!Number.isFinite(pricePerDay) || pricePerDay <= 0) fieldErrors.pricePerDay = 'Укажите цену больше нуля.';
    else if (pricePerDay > MAX_PRICE_PER_DAY) fieldErrors.pricePerDay = 'Цена за сутки не должна превышать 1 000 000 000 ₽.';
    if (!category) fieldErrors.category = 'Выберите категорию.';
    if (!image && !editId) fieldErrors.image = 'Выберите файл фотографии.';
    else if (image && !PHOTO_EXTENSIONS.test(image.name)) fieldErrors.image = 'Выберите файл JPG, PNG или WebP.';
    else if (image && (image.size === 0 || image.size > MAX_PHOTO_BYTES)) fieldErrors.image = 'Фотография должна занимать не больше 5 МБ.';

    if (existingPhotos.length + additionalPhotos.length > 5) fieldErrors.additionalPhotos = 'Можно добавить не больше пяти дополнительных фотографий.';
    else if (additionalPhotos.some(file => !PHOTO_EXTENSIONS.test(file.name) || file.size === 0 || file.size > MAX_PHOTO_BYTES)) fieldErrors.additionalPhotos = 'Выберите JPG, PNG или WebP до 5 МБ каждый.';
    setErrors(fieldErrors);
    setServerError('');
    if (Object.keys(fieldErrors).length) {
      event.currentTarget.elements.namedItem(Object.keys(fieldErrors)[0])?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const body = new FormData();
      body.append('title', title);
      body.append('description', description);
      body.append('pricePerDay', values.pricePerDay);
      body.append('category', category);
      if (image) body.append('image', image);
      additionalPhotos.forEach(file => body.append('additionalPhotos', file));
      if (editId) await api.put(`/api/equipment/${encodeURIComponent(editId)}`, body);
      else await api.post('/api/equipment', body);
      navigate('/my-equipment', { replace: true, state: editId ? { equipmentUpdated: true } : { equipmentPublished: true } });
    } catch (error) {
      setServerError(apiError(error, editId ? 'Не удалось сохранить оборудование. Попробуйте ещё раз.' : 'Не удалось опубликовать оборудование. Попробуйте ещё раз.'));
      setIsSubmitting(false);
    }
  }

  const fieldProps = (name) => ({
    id: `equipment-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    required: true,
    disabled: isSubmitting || !loaded,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `equipment-error-${name}` : undefined,
  });
  const fieldError = (name) => errors[name] && (
    <p id={`equipment-error-${name}`} className={styles.errorText}>{errors[name]}</p>
  );

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.container}>
        <h1 className={styles.title}>{editId ? 'Редактировать оборудование' : 'Добавить оборудование'}</h1>
        <form className={styles.form} onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
          <div className={styles.fieldGroup}>
            <label htmlFor="equipment-title" className={styles.label}>Название</label>
            <input {...fieldProps('title')} type="text" maxLength={255} className={styles.input}
              placeholder="Например, проектор Epson EB-FH06" />
            {fieldError('title')}
          </div>
          <div className={styles.fieldGroup}>
            <label htmlFor="equipment-description" className={styles.label}>Описание</label>
            <textarea {...fieldProps('description')} maxLength={255} className={styles.textarea} rows={4}
              placeholder="Расскажите о состоянии и комплектации" />
            {fieldError('description')}
          </div>
          <div className={styles.row}>
            <div className={styles.fieldGroup}>
              <label htmlFor="equipment-pricePerDay" className={styles.label}>Цена за сутки, ₽</label>
              <input {...fieldProps('pricePerDay')} type="number" step="any" max={MAX_PRICE_PER_DAY}
                className={styles.input} placeholder="1500" />
              {fieldError('pricePerDay')}
            </div>
            <div className={styles.fieldGroup}>
              <label htmlFor="equipment-category" className={styles.label}>Категория</label>
              <select {...fieldProps('category')} className={styles.select}>
                <option value="">Выберите категорию</option>
                {Object.entries(CATEGORY_LABELS).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
              </select>
              {fieldError('category')}
            </div>
          </div>
          <div className={styles.fieldGroup}>
            <label htmlFor="equipment-image" className={styles.label}>Фотография</label>
            <input id="equipment-image" name="image" type="file" accept=".jpg,.jpeg,.png,.webp"
              onChange={handlePhotoChange} required={!editId} disabled={isSubmitting || !loaded} className={styles.input}
              aria-invalid={Boolean(errors.image)} aria-describedby={errors.image ? 'equipment-error-image' : undefined} />
            {fieldError('image')}
            {photoUrl && (
              <div className={styles.previewContainer}>
                {failedUrl === photoUrl ? <ImagePlaceholder /> : (
                  <img key={photoUrl} src={photoUrl} alt="Предпросмотр фотографии оборудования" className={styles.previewImage}
                    onError={() => setFailedUrl(photoUrl)} />
                )}
              </div>
            )}
          </div>
          <div className={styles.fieldGroup}>
            <label htmlFor="equipment-additionalPhotos" className={styles.label}>Дополнительные фотографии</label>
            <p id="equipment-photos-help">До пяти фотографий, JPG, PNG или WebP до 5 МБ каждая. Уже добавлено: {existingPhotos.length}.</p>
            <input id="equipment-additionalPhotos" name="additionalPhotos" type="file" multiple accept=".jpg,.jpeg,.png,.webp"
              disabled={isSubmitting || !loaded} className={styles.input}
              aria-invalid={Boolean(errors.additionalPhotos)} aria-describedby={errors.additionalPhotos ? 'equipment-photos-help equipment-error-additionalPhotos' : 'equipment-photos-help'}
              onChange={event => { setAdditionalPhotos(Array.from(event.currentTarget.files || [])); setErrors(previous => ({ ...previous, additionalPhotos: '' })); }} />
            {fieldError('additionalPhotos')}
            {additionalPhotos.length > 0 && <ul>{additionalPhotos.map((file, index) => <li key={index}>{file.name}</li>)}</ul>}
          </div>
          {serverError && <p className={styles.errorText} role="alert">{serverError}</p>}
          <div className={styles.footer}>
            <button type="button" className={styles.cancelButton} disabled={isSubmitting}
              onClick={() => navigate('/my-equipment')}>Отмена</button>
            <button type="submit" className={styles.submitButton} disabled={isSubmitting || !loaded}>
              {isSubmitting ? 'Сохранение…' : editId ? 'Сохранить' : 'Опубликовать'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
