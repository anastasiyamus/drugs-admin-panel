type PlaceholderPageProps = {
  title: string;
};

export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section className="ds-page" aria-labelledby="page-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="page-title">{title}</h1>
          </div>
        </header>
      </div>
    </section>
  );
}
