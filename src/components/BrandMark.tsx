interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  withText?: boolean;
}

export function BrandMark({ size = "md", withText = true }: BrandMarkProps) {
  return (
    <div className={`brand-mark brand-mark--${size}`}>
      <div className="brand-symbol" aria-hidden="true">
        <div className="brand-basket">
          <span />
          <span />
          <span />
        </div>
        <div className="brand-khata">
          <i />
          <i />
          <i />
        </div>
        <div className="brand-leaf" />
      </div>
      {withText ? (
        <div className="brand-copy">
          <strong>Grocery Khata</strong>
          <small>Plan groceries. Track expenses. Save smarter.</small>
        </div>
      ) : null}
    </div>
  );
}
