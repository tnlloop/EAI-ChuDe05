import { useEffect, useRef, useState } from 'react';
import config from '../config.js';
import { api } from '../api.js';
import { friendlyError } from '../utils.js';

/** Hộp thoại thêm mới: người dùng chỉ chọn / nhập các thông tin cần thiết. */
export default function RecordDialog({ items, onClose, onSaved }) {
  const [values, setValues] = useState(config.defaults);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const firstField = useRef(null);

  useEffect(() => {
    firstField.current?.focus();
    const onKey = (e) => e.key === 'Escape' && !submitting && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const change = (name, raw) => {
    const field = config.fields.find((f) => f.name === name);
    const value = field.type === 'money' ? raw.replace(/\D/g, '') : raw;
    setValues((v) => ({ ...v, [name]: value, ...(config.onChange ? config.onChange(name, value, v) : {}) }));
    setErrors((e) => ({ ...e, [name]: undefined }));
    setSubmitError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = config.validate(values, items);
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      await api.create(config.buildPayload(values));
      onSaved(config.successMessage(values));
    } catch (err) {
      setSubmitError(friendlyError(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !submitting && onClose()}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="dlg-title" onSubmit={submit} noValidate>
        <h2 id="dlg-title">{config.dialog.title}</h2>

        {config.fields.map((f, i) => {
          const hint = f.hint?.(values);
          return (
            <div className={errors[f.name] ? 'field has-error' : 'field'} key={f.name}>
              <label htmlFor={f.name}>{f.label}</label>
              {f.type === 'select' ? (
                <select
                  id={f.name}
                  ref={i === 0 ? firstField : undefined}
                  value={values[f.name]}
                  onChange={(e) => change(f.name, e.target.value)}
                >
                  <option value="">{f.placeholder}</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <div className="input-suffix">
                  <input
                    id={f.name}
                    ref={i === 0 ? firstField : undefined}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={f.placeholder}
                    value={values[f.name] ? new Intl.NumberFormat('vi-VN').format(values[f.name]) : ''}
                    onChange={(e) => change(f.name, e.target.value)}
                  />
                  {f.suffix && <span>{f.suffix}</span>}
                </div>
              )}
              {errors[f.name] ? <p className="field-msg">{errors[f.name]}</p> : hint && <p className="field-hint">{hint}</p>}
            </div>
          );
        })}

        {submitError && <div className="alert alert-error" role="alert">{submitError}</div>}

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>Huỷ</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Đang lưu…' : config.dialog.submit}
          </button>
        </div>
      </form>
    </div>
  );
}
