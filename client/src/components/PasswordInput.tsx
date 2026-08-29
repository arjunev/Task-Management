import { useState } from 'react';

type PasswordInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
};

export function PasswordInput({ value, onChange, placeholder }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-input">
      <input required minLength={6} type={visible ? 'text' : 'password'} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} />
      <button type="button" className="password-toggle" onClick={() => setVisible(current => !current)}>{visible ? 'Hide' : 'Show'}</button>
    </div>
  );
}
