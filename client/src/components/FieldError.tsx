export function FieldError({ message }: { message: string }) {
  return message ? <small className="field-error">{message}</small> : null;
}
