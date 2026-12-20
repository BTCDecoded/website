export default function Layout({ children, dark = false }) {
  return (
    <div className={`layout-root${dark ? " layout-root--flagship" : ""}`}>
      {children}
    </div>
  );
}
