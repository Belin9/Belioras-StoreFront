/* Payment Marks */

// The brands' own artwork in their own colours, because a shopper scans for
// the logo they recognise. Each sits on a small rounded card with a hairline.
function Chip({ label, bg = "#FFFFFF", children }) {
  return (
    <li>
      <svg
        role="img"
        aria-label={label}
        viewBox="0 0 48 30"
        className="h-7 w-auto overflow-hidden rounded-[4px] shadow-[0_0_0_1px_rgba(18,7,0,0.12)] sm:h-8"
      >
        <title>{label}</title>
        <rect width="48" height="30" rx="4" fill={bg} />
        {children}
      </svg>
    </li>
  );
}

function Visa() {
  return (
    <Chip label="Visa">
      <text
        x="24"
        y="16"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#1434CB"
        fontSize="13"
        fontWeight="800"
        fontStyle="italic"
        fontFamily="Georgia, 'Times New Roman', serif"
        letterSpacing="-0.3"
      >
        VISA
      </text>
    </Chip>
  );
}

function Mastercard() {
  return (
    <Chip label="Mastercard">
      {/* The interlocking circles alone are the recognisable mark — no
          wordmark needed, and adding one would crowd a 48x30 chip. */}
      <circle cx="20" cy="15" r="8.5" fill="#EB001B" />
      <circle cx="28" cy="15" r="8.5" fill="#F79E1B" />
      <path
        d="M24 8.7a8.5 8.5 0 0 1 0 12.6 8.5 8.5 0 0 1 0-12.6Z"
        fill="#FF5F00"
      />
    </Chip>
  );
}

function Amex() {
  return (
    <Chip label="American Express" bg="#006FCF">
      <text
        x="24"
        y="16"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#FFFFFF"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="var(--font-sans)"
        letterSpacing="0.5"
      >
        AMEX
      </text>
    </Chip>
  );
}

function PayPal() {
  return (
    <Chip label="PayPal">
      {/* PayPal's wordmark is genuinely two-toned — a lighter blue "Pay"
          layered behind a darker navy "Pal" — reproduced here with two
          overlapping text runs rather than a single flat colour. */}
      <text
        x="24.6"
        y="16.6"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#009CDE"
        fontSize="11"
        fontWeight="700"
        fontStyle="italic"
        fontFamily="var(--font-sans)"
      >
        PayPal
      </text>
      <text
        x="24"
        y="16"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#003087"
        fontSize="11"
        fontWeight="700"
        fontStyle="italic"
        fontFamily="var(--font-sans)"
      >
        PayPal
      </text>
    </Chip>
  );
}

function ApplePay() {
  return (
    <Chip label="Apple Pay">
      <g transform="translate(9, 8.5)">
        {/* Compact apple silhouette, notch and leaf included. */}
        <path
          d="M6.2 2.6c.5-.6 1.3-1.05 2.03-1.08.09.63-.15 1.28-.55 1.78-.42.51-1.06.9-1.72.85-.1-.63.19-1.28.24-1.55Z"
          fill="#000"
        />
        <path
          d="M8.4 3.5c-1.05-.06-1.94.58-2.44.58-.51 0-1.28-.55-2.11-.54-1.08.02-2.08.62-2.63 1.58-1.13 1.93-.29 4.79.8 6.36.54.78 1.18 1.65 2.02 1.62.81-.03 1.12-.52 2.1-.52.98 0 1.25.52 2.11.5.87-.02 1.42-.79 1.96-1.57.62-.89.87-1.75.88-1.8-.02-.01-1.69-.65-1.71-2.57-.01-1.6 1.31-2.38 1.37-2.42-.75-1.1-1.92-1.22-2.35-1.24Z"
          fill="#000"
        />
      </g>
      <text
        x="30"
        y="16.5"
        dominantBaseline="central"
        fill="#000"
        fontSize="10.5"
        fontWeight="500"
        fontFamily="var(--font-sans)"
      >
        Pay
      </text>
    </Chip>
  );
}

function GooglePay() {
  return (
    <Chip label="Google Pay">
      <text x="9" y="16.5" dominantBaseline="central" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
        <tspan fill="#4285F4">G</tspan>
      </text>
      <text x="19" y="16.5" dominantBaseline="central" fill="#5F6368" fontSize="10.5" fontWeight="500" fontFamily="var(--font-sans)">
        Pay
      </text>
    </Chip>
  );
}

function Klarna() {
  return (
    <Chip label="Klarna" bg="#FFB3C7">
      <text
        x="24"
        y="16.5"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#0B051D"
        fontSize="11"
        fontWeight="700"
        fontFamily="var(--font-sans)"
      >
        Klarna
      </text>
    </Chip>
  );
}

function Maestro() {
  return (
    <Chip label="Maestro">
      <circle cx="20" cy="15" r="8.5" fill="#EB001B" />
      <circle cx="28" cy="15" r="8.5" fill="#00A2E5" />
      <path d="M24 8.7a8.5 8.5 0 0 1 0 12.6 8.5 8.5 0 0 1 0-12.6Z" fill="#7375CF" />
    </Chip>
  );
}

function Discover() {
  return (
    <Chip label="Discover">
      <path d="M22 30 L48 18 V30 Z" fill="#F48120" />
      <text x="24" y="12.5" textAnchor="middle" dominantBaseline="central" fill="#231F20" fontSize="7.2" fontWeight="700" fontFamily="var(--font-sans)" letterSpacing="-0.1">
        DISC
        <tspan fill="#F48120">●</tspan>
        VER
      </text>
    </Chip>
  );
}

function Jcb() {
  return (
    <Chip label="JCB">
      <rect x="9" y="6" width="9" height="18" rx="2.5" fill="#0E4C96" />
      <rect x="19.5" y="6" width="9" height="18" rx="2.5" fill="#E4002B" />
      <rect x="30" y="6" width="9" height="18" rx="2.5" fill="#00A651" />
      <text x="13.5" y="15.5" textAnchor="middle" dominantBaseline="central" fill="#FFF" fontSize="8" fontWeight="700" fontFamily="var(--font-sans)">J</text>
      <text x="24" y="15.5" textAnchor="middle" dominantBaseline="central" fill="#FFF" fontSize="8" fontWeight="700" fontFamily="var(--font-sans)">C</text>
      <text x="34.5" y="15.5" textAnchor="middle" dominantBaseline="central" fill="#FFF" fontSize="8" fontWeight="700" fontFamily="var(--font-sans)">B</text>
    </Chip>
  );
}

// `footer` for the footer; `checkout` is the old site's "Guaranteed safe
// checkout" row on product pages, in its order.
const SETS = {
  footer: [Visa, Mastercard, Amex, PayPal, ApplePay, GooglePay, Klarna],
  checkout: [Klarna, PayPal, Visa, Mastercard, Maestro, Amex, Discover, Jcb],
};

export default function FooterPaymentMarks({ className = "", set = "footer" }) {
  const marks = SETS[set] ?? SETS.footer;
  return (
    <ul
      className={`flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 ${className}`}
      aria-label="Accepted payment methods"
    >
      {marks.map((Mark) => (
        <Mark key={Mark.name} />
      ))}
    </ul>
  );
}
