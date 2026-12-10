export function HeroImage() {
  return (
    <figure className="hero-image">
      <img
        src="/images/mixing-desk.webp"
        alt=""
        width="960"
        height="639"
        decoding="async"
        fetchPriority="high"
      />
    </figure>
  );
}
