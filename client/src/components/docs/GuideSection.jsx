export function GuideSection({ id, title, children }) {
  return (
    <section aria-labelledby={id} className="panel guide-section">
      <h3 id={id}>{title}</h3>
      {children}
    </section>
  );
}
