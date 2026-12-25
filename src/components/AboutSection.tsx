import RichText from "./RichText";
import SectionHeading from "./SectionHeading";
import TiltPhoto from "./TiltPhoto";
import { profile } from "@/data/profile";

const AboutSection = () => (
  <section id="sobre" className="section on-space">
    <div className="flex flex-col items-start gap-10 md:flex-row md:justify-between">
      <div>
        <SectionHeading title="Sobre mim:" align="left" />
        <div className="space-y-7 leading-7 text-foreground/80">
          {profile.about.map((paragraph) => (
            <p key={paragraph}>
              <RichText text={paragraph} />
            </p>
          ))}
        </div>
      </div>

      <TiltPhoto
        src={profile.aboutPhoto}
        alt={`Foto de ${profile.name}`}
        className="h-[358px] w-[300px] rounded-[8px]"
      />
    </div>
  </section>
);

export default AboutSection;
