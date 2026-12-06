import { Facebook, Instagram, Linkedin } from "lucide-react";

const profiles = [
  {
    name: "Facebook",
    url: "https://www.facebook.com/profile.php?id=61595219065478",
    Icon: Facebook,
  },
  {
    name: "Instagram",
    url: "https://www.instagram.com/elpasosbestlawyers/",
    Icon: Instagram,
  },
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/company/elpasosbestlawyers/",
    Icon: Linkedin,
  },
];

export default function SocialLinks({ spanish = false }: { spanish?: boolean }) {
  return (
    <nav aria-label={spanish ? "Redes sociales" : "Social media"}>
      <p className="mb-3 text-sm font-bold text-white">
        {spanish ? "Siguenos en redes sociales" : "Follow Us"}
      </p>
      <div className="flex flex-wrap gap-3">
        {profiles.map(({ name, url, Icon }) => (
          <a
            key={name}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={name}
            title={name}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D4A62A] text-[#D4A62A] transition hover:bg-[#D4A62A] hover:text-[#0F2A43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A62A]"
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </a>
        ))}
      </div>
    </nav>
  );
}
