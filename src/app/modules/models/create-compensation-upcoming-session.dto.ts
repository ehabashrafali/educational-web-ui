import { SessionDuration } from "./session.dto";

export interface CreateCompensationUpcomingSessionDto {
  studentId: string;
  instructorId: string;
  sessionDateTime: string;
  duration: SessionDuration;
}
