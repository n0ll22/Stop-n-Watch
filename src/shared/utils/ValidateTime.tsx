export const validateTime = (v: string, min: number, max: number, field: 'h' | 'm' | 's') => {
  const error = { [field]: '' };

  if (v.trim() === '') {
    error[field] = 'Field is required';
    return null;
  }

  const value = Number(v);

  console.log(value);

  if (!Number.isInteger(value) || value < min || value > max) {
    error[field] = `Must be a number between ${min} and ${max}`;
    return null;
  }

  error[field] = '';
  return { error, value };
};
