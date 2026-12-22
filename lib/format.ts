const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}

export function formatGrade(grader: string, grade: number): string {
  return `${grader} ${Number.isInteger(grade) ? grade : grade.toFixed(1)}`;
}
