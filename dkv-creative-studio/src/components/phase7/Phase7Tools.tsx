import { Card, EmptyState } from '../Ui';
import type { Phase7Features } from '../../lib/phase7';
import type { Phase7FeatureKey, Profile } from '../../types/database';
import { AiTutorTool, CareerSimulatorTool, FreelanceSimulatorTool } from './AIAndSimulators';
import { AchievementTool, AnalyticsTool, AdminTool, TeacherReportTool } from './InsightsAndFacilities';
import { CertificateTool, CompetitionTool } from './ShowcaseAndCredentials';
import { EquipmentTool, NotificationTool, StudioTool } from './OperationsTools';

export type Phase7Tab = 'tutor' | 'career' | 'freelance' | 'competitions' | 'certificates' | 'analytics' | 'reports' | 'achievement' | 'equipment' | 'studio' | 'notifications' | 'admin';
type Props = { tab: Phase7Tab; profile: Profile; classId: string; features: Phase7Features; onFeaturesChanged: (features: Phase7Features) => void };
const featureFor: Partial<Record<Phase7Tab, Phase7FeatureKey>> = {
  tutor: 'ai_tutor_enabled', career: 'career_simulator_enabled', freelance: 'freelance_simulator_enabled', competitions: 'competitions_enabled',
  certificates: 'certificates_enabled', analytics: 'competency_analytics_enabled', reports: 'teacher_reports_enabled', achievement: 'achievement_dashboard_enabled',
  equipment: 'equipment_enabled', studio: 'studio_booking_enabled', notifications: 'notifications_enabled',
};

export function Phase7ToolContent(props: Props) {
  const { tab, profile, classId, features } = props;
  const featureKey = featureFor[tab];
  if (featureKey && !features.flags[featureKey] && !['equipment','studio','notifications'].includes(tab)) return <Card><EmptyState icon={<span className="text-lg">⏸</span>} title="Fitur dinonaktifkan administrator" description="Akses fitur ini sedang dijeda. Pengaturan dapat diubah oleh Super Admin pada tab System Admin." /></Card>;
  switch (tab) {
    case 'tutor': return <AiTutorTool profile={profile} classId={classId} />;
    case 'career': return <CareerSimulatorTool profile={profile} classId={classId} />;
    case 'freelance': return <FreelanceSimulatorTool profile={profile} classId={classId} />;
    case 'competitions': return <CompetitionTool profile={profile} classId={classId} />;
    case 'certificates': return <CertificateTool profile={profile} classId={classId} />;
    case 'analytics': return <AnalyticsTool profile={profile} classId={classId} />;
    case 'reports': return <TeacherReportTool profile={profile} classId={classId} />;
    case 'achievement': return <AchievementTool profile={profile} classId={classId} />;
    case 'equipment': return <EquipmentTool profile={profile} classId={classId} enabled={features.flags.equipment_enabled} />;
    case 'studio': return <StudioTool profile={profile} classId={classId} enabled={features.flags.studio_booking_enabled} />;
    case 'notifications': return <NotificationTool />;
    case 'admin': return <AdminTool features={features} onFeaturesChanged={props.onFeaturesChanged} />;
  }
}
