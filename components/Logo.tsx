// Logo AFRILAMES (fichier fourni : public/images/logo-afrilames.png, fond transparent).
// Le logo contient déjà le nom et le slogan : il n'est pas répété en texte à côté.
export default function Logo({ height = 56 }: { height?: number }) {
  return (
    <img src="/images/logo-afrilames.png" width={Math.round(height * 900 / 224)} height={height} alt="" aria-hidden="true" decoding="async" />
  );
}
