import RichText from "./RichText";
import TiltPhoto from "./TiltPhoto";
import TypedName from "./TypedName";
import NetworkLink from "./NetworkLink";
import { networks, profile } from "@/data/profile";

const HeroSection = () => (
  <section
    id="home"
    className="on-space flex min-h-[100svh] items-center px-4 pb-20 pt-24 md:px-10 lg:pl-[120px] lg:pr-0 xl:pl-[240px]"
  >
    {/* A partir de 1024px o bloco fica à esquerda: o buraco negro ocupa a direita */}
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center text-center lg:mx-0 lg:w-[calc(54vw-120px)] xl:w-[calc(54vw-240px)]">
      <div className="flex items-center gap-4 text-left sm:flex-col sm:gap-6 sm:text-center">
        <TiltPhoto
          src={profile.heroPhoto}
          alt={`Foto de ${profile.name}`}
          className="h-[120px] w-24 rounded-2xl sm:h-[400px] sm:w-80 sm:rounded-3xl lg:h-[360px] lg:w-72 xl:h-[400px] xl:w-80"
        />
        <div>
          <p className="text-xs sm:text-sm">Oi! Eu sou o</p>
          <h1 className="text-xl font-normal leading-7 sm:min-h-10 sm:text-[30px] sm:leading-10">
            <TypedName name={profile.name} />
          </h1>
          <p className="text-xs text-foreground/70 sm:text-sm">{profile.role}</p>
        </div>
      </div>

      <div className="mt-8 space-y-4 text-sm leading-7 sm:text-base sm:leading-8">
        {profile.intro.map((paragraph) => (
          <p key={paragraph}>
            <RichText text={paragraph} />
          </p>
        ))}
      </div>

      <p className="mt-6 text-xs text-foreground/70 sm:text-sm">
        Me encontre no <NetworkLink network={networks.github} className="text-link" /> e{" "}
        <NetworkLink network={networks.linkedin} className="text-link" />.
      </p>
    </div>
  </section>
);

export default HeroSection;
