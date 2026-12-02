import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AddEquipmentPage.module.css';

const CATEGORIES = [
  { code: 'LIGHTING', label: 'Световое оборудование' },
  { code: 'SOUND', label: 'Звуковое оборудование' },
  { code: 'PHOTO_VIDEO', label: 'Фото- и видеотехника' },
  { code: 'SPECIAL_EFFECTS', label: 'Оборудование для спецэффектов' },
  { code: 'POWER', label: 'Электропитание' },
  { code: 'STAGE_PROJECTION', label: 'Сценическое и проекционное оборудование' },
  { code: 'EVENT_FURNITURE', label: 'Мебель и оборудование для мероприятий' },
  { code: 'OTHER', label: 'Другое' },
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const AddEquipmentPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Состояния формы
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
  });

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  
  // Состояния отправки
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const processFile = (selectedFile) => {
    setFileError('');
    
    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setFileError('Неподдерживаемый формат. Разрешены: JPG, JPEG, PNG, WebP.');
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      setFileError('Файл слишком большой. Максимальный размер: 5 МБ.');
      return;
    }

    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
  };

  // Drag & Drop
  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length > 0) processFile(e.dataTransfer.files[0]);
  };
  const handleFileSelect = (e) => {
    if (e.target.files?.length > 0) processFile(e.target.files[0]);
    e.target.value = null;
  };
  const handleRemoveFile = () => {
    setFile(null);
    setPreviewUrl('');
    setFileError('');
  };

  // ОТПРАВКА НА СЕРВЕР (Задачи 2 и 3)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    // Валидация
    if (!formData.name || !formData.price || !formData.category) {
      setServerError('Пожалуйста, заполните все обязательные поля.');
      return;
    }
    if (!file) {
      setFileError('Фотография обязательна для публикации.');
      return;
    }

    setIsSubmitting(true);

    // Подготовка FormData
    const data = new FormData();
    data.append('name', formData.name);
    data.append('description', formData.description);
    data.append('price', formData.price);
    data.append('category', formData.category);
    data.append('image', file); // Поле image строго по ТЗ

    try {
      const token = localStorage.getItem('token'); // Если нужен JWT

      const response = await fetch('http://localhost:18080/api/equipment', {
        method: 'POST',
        headers: {
          // 'Content-Type': 'multipart/form-data' указывать НЕ НУЖНО, fetch сам добавит boundary
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: data,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || 'Ошибка при добавлении оборудования');
      }

      // Успех: показываем сообщение и редиректим
      alert('Оборудование успешно добавлено!');
      navigate('/my-equipment');

    } catch (err) {
      // Ошибка: данные в стейте сохраняются, пользователь может исправить и отправить снова
      setServerError(err.message || 'Не удалось связаться с сервером.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>Добавить оборудование</h1>
          <p className={styles.subtitle}>Заполните данные для объявления об аренде.</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {serverError && <div className={styles.serverError}>{serverError}</div>}

          {/* ... (Поля Название, Описание, Цена, Категория остаются без изменений, как в прошлом шаге) ... */}
          <div className={styles.fieldGroup}>
            <label className={styles.label}>Название</label>
            <input type="text" name="name" className={styles.input} placeholder="Например, проектор Epson EB-FH06" value={formData.name} onChange={handleChange} required disabled={isSubmitting} />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Описание</label>
            <textarea name="description" className={styles.textarea} placeholder="Расскажите о состоянии и комплектации" value={formData.description} onChange={handleChange} rows={4} disabled={isSubmitting} />
          </div>

          <div className={styles.row}>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Цена за сутки</label>
              <div className={styles.priceWrapper}>
                <input type="number" name="price" className={styles.input} placeholder="Например, 1 500" value={formData.price} onChange={handleChange} min="0" required disabled={isSubmitting} />
                <span className={styles.currency}>₽</span>
              </div>
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Категория</label>
              <select name="category" className={styles.select} value={formData.category} onChange={handleChange} required disabled={isSubmitting}>
                <option value="" disabled>Выберите категорию</option>
                {CATEGORIES.map((cat) => <option key={cat.code} value={cat.code}>{cat.label}</option>)}
              </select>
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Фотография</label>
            {!previewUrl ? (
              <div className={`${styles.dropzone} ${isDragging ? styles.dragging : ''} ${fileError ? styles.hasError : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={() => !isSubmitting && fileInputRef.current.click()}>
                <svg className={styles.uploadIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                <p className={styles.dropzoneText}>Перетащите фотографию сюда или выберите файл</p>
                <button type="button" className={styles.browseButton}>Выбрать фотографию</button>
                <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept=".jpg,.jpeg,.png,.webp" className={styles.fileInput} disabled={isSubmitting} />
              </div>
            ) : (
              <div className={styles.previewContainer}>
                <img src={previewUrl} alt="Предпросмотр" className={styles.previewImage} />
                {!isSubmitting && <button type="button" className={styles.removeButton} onClick={handleRemoveFile} title="Удалить фото">✕</button>}
              </div>
            )}
            {fileError && <p className={styles.errorText}>{fileError}</p>}
          </div>

          <div className={styles.footer}>
            <button type="button" className={styles.cancelButton} onClick={() => navigate(-1)} disabled={isSubmitting}>Отмена</button>
            <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
              {isSubmitting ? 'Отправка...' : 'Опубликовать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEquipmentPage;