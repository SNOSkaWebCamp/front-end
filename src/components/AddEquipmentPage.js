import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { apiError } from '../api';
import { CATEGORY_LABELS, ImagePlaceholder } from './productUtils';
import styles from './CSS/AddEquipmentPage.module.css';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

export default function AddEquipmentPage() {
  const navigate = useNavigate();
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
    if (isSubmitting) return;

    const title = values.title.trim();
    const description = values.description.trim();
    const pricePerDay = Number(values.pricePerDay);
    const { category } = values;
    /** @type {Record<string, string>} */
    const fieldErrors = {};
    if (!title) fieldErrors.title = 'Введите название.';
    if (!description) fieldErrors.description = 'Добавьте описание.';
    if (!Number.isFinite(pricePerDay) || pricePerDay <= 0) fieldErrors.pricePerDay = 'Укажите цену больше нуля.';
    if (!category) fieldErrors.category = 'Выберите категорию.';
    if (!image || image.size === 0) fieldErrors.image = 'Выберите файл фотографии.';
    else if (!PHOTO_EXTENSIONS.test(image.name)) fieldErrors.image = 'Выберите файл JPG, PNG или WebP.';
    else if (image.size > MAX_PHOTO_BYTES) fieldErrors.image = 'Фотография должна занимать не больше 5 МБ.';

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
      body.append('image', image);
      await api.post('/api/equipment', body);
      navigate('/my-equipment', { replace: true, state: { equipmentPublished: true } });
    } catch (error) {
      setServerError(apiError(error, 'Не удалось опубликовать оборудование. Попробуйте ещё раз.'));
      setIsSubmitting(false);
    }
  }

  const fieldProps = (name) => ({
    id: `equipment-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    required: true,
    disabled: isSubmitting,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `equipment-error-${name}` : undefined,
  });
  const fieldError = (name) => errors[name] && (
    <p id={`equipment-error-${name}`} className={styles.errorText}>{errors[name]}</p>
  );

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.container}>
        <h1 className={styles.title}>Добавить оборудование</h1>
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
              <input {...fieldProps('pricePerDay')} type="number" step="any" className={styles.input} placeholder="1500" />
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
              onChange={handlePhotoChange} required disabled={isSubmitting} className={styles.input}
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
          {serverError && <p className={styles.errorText} role="alert">{serverError}</p>}
          <div className={styles.footer}>
            <button type="button" className={styles.cancelButton} disabled={isSubmitting}
              onClick={() => navigate('/my-equipment')}>Отмена</button>
            <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
              {isSubmitting ? 'Публикация…' : 'Опубликовать'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
