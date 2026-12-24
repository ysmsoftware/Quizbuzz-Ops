export type DemoSignIn = 'DEMO_PASSWORD' | 'OWN_PASSWORD' | 'EMAIL_CODE' | 'NONE';
export interface DemoTester { as: 'HEAD' | 'TEACHER' | 'LEARNER'; name: string; email: string; signIn: DemoSignIn }
export interface DemoCollegeStatus {
  name: string; slug: string; state: 'EMPTY' | 'QUEUED' | 'RUNNING' | 'READY' | 'FAILED'; canFill: boolean; reasons: string[];
  step: string | null; error: string | null; startedBy: string | null; startedAt: string | null; finishedAt: string | null;
  testers: DemoTester[]; liveUntil: string | null;
  checklist: { attendance: boolean; signingKey: boolean; teacher: boolean; learners: number; nextLecture: { subject: string; startsAt: string; endsAt: string; room: string | null } | null } | null;
}
export interface DemoTestersInput { head?: string | null; teacher?: string | null; learners: string[] }
export interface DemoLogins {
  staff: { name: string; title: string; department: string; role: string; email: string; signIn: DemoSignIn; tester: boolean }[];
  learners: { name: string; class: string; email: string; signIn: DemoSignIn; tester: boolean }[];
}
