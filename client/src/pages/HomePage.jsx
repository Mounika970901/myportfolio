import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { LoadingScreen } from '../components/LoadingScreen.jsx';
import { HeroSection } from '../sections/HeroSection.jsx';
import { AboutSection } from '../sections/AboutSection.jsx';
import { SkillsSection } from '../sections/SkillsSection.jsx';
import { ProjectsSection } from '../sections/ProjectsSection.jsx';
import { ExperienceSection } from '../sections/ExperienceSection.jsx';
import { EducationSection } from '../sections/EducationSection.jsx';
import { CertificationsSection } from '../sections/CertificationsSection.jsx';
import { LanguagesSection } from '../sections/LanguagesSection.jsx';
import { ContactSection } from '../sections/ContactSection.jsx';

export function HomePage() {
  const { settings, loading, error, refreshAll } = usePortfolio();

  useDocumentMeta({
    title: settings?.seoTitle || 'Peethani Mounika — Software Developer Portfolio',
    description:
      settings?.seoDescription ||
      'Personal portfolio of Peethani Mounika, B.Tech Information Technology graduate from Hyderabad, Telangana.',
  });

  if (loading) {
    return <LoadingScreen label="Loading Portfolio" />;
  }

  return (
    <>
      {error && (
        <div
          role="alert"
          className="border-b border-[var(--accent)] bg-[#fdf6f4] px-5 py-3 text-center text-xs text-[var(--accent)]"
        >
          <span>{error} </span>
          <button
            type="button"
            onClick={() => refreshAll(false)}
            className="ml-2 underline underline-offset-2 font-medium"
          >
            Retry
          </button>
        </div>
      )}
      <HeroSection />
      <AboutSection />
      <SkillsSection />
      <ProjectsSection />
      <ExperienceSection />
      <EducationSection />
      <CertificationsSection />
      <LanguagesSection />
      <ContactSection />
    </>
  );
}

