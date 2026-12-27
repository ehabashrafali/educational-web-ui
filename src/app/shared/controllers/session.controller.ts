import { environment } from "environments/environment";

export const SessionController = {
  get LiveSessions() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/live`;
  },
  get CreateUpcomingSession() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/create-upcoming-session`;
  },
  get CreateSession() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/create-session`;
  },
  get GetSessionsByIdAndDate() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions`;
  },
  get GetSessions() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/search`;
  },
  get delete() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/delete-session`;
  },
  get getSessionsByUserId() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/get-sessions-by-user-id`;
  },
  get getSessionById() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/get-session-by-id`;
  },
  get Update() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/update-session`;
  },
  get GetTimeTable() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/time-table`;
  },
  get RescheduleSession() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/reschedule-session`;
  },
  get CancelUpCommingSession() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/cancel-upcomming-session`;
  },
  get SetAsPending() {
    const baseUrl = environment.Config?.crescentUrls?.baseUrl;
    return `${baseUrl}/api/sessions/set-as-pending`;
  },
};
