import { CreateCompensationUpcomingSessionDto } from "app/modules/models/create-compensation-upcoming-session.dto";
import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { SessionController } from "../controllers/session.controller";
import { SessionDto } from "app/modules/models/session.dto";
import { Role } from "app/core/user/user.types";
import { GetSessionsResult } from "app/modules/models/get-sessions-result";
import { UpcomingSessionsDto } from "app/modules/models/upcoming-sessions.dto";

@Injectable({
  providedIn: "root",
})
export class SessionService {
  private _httpClient = inject(HttpClient);
  constructor() {}

  createUpcomingSession(request: CreateCompensationUpcomingSessionDto, isCompensation: boolean) {
    return this._httpClient.post<UpcomingSessionsDto>(
      SessionController.CreateUpcomingSession,
      request,
      { params: { isCompensation } },
    );
  }

  CreateSession(sessionDto: SessionDto) {
    const url = SessionController.CreateSession;
    return this._httpClient.post(`${url}`, sessionDto);
  }
  cancelUpCommingSession(meetingId: number, role: Role) {
    const url = SessionController.CancelUpCommingSession;
    return this._httpClient.delete(`${url}/${meetingId}`, {
      params: { role: role },
    });
  }
  GetSessionsByIdAndDate(id: string, role: Role, date: string) {
    const url = SessionController.GetSessionsByIdAndDate;
    return this._httpClient.get<SessionDto[]>(`${url}/${id}`, {
      params: { date: date, role: role },
    });
  }

  getLiveSessions() {
    return this._httpClient.get<UpcomingSessionsDto[]>(SessionController.LiveSessions);
  }

  getTimeTable(id: string, role: Role) {
    const url = SessionController.GetTimeTable;
    return this._httpClient.get<UpcomingSessionsDto[]>(`${url}/${id}`, {
      params: { role: role },
    });
  }

  GetSessions(pageNumber: number, pageSize: number) {
    const url = SessionController.GetSessions;
    return this._httpClient.get<GetSessionsResult>(`${url}`, {
      params: {
        pageNumber: pageNumber,
        pageSize: pageSize,
      },
    });
  }

  deleteSession(id: string) {
    const url = SessionController.delete;
    return this._httpClient.delete(`${url}/${id}`);
  }
  getSessionsByUserId(id: string, role: Role) {
    const url = SessionController.getSessionsByUserId;
    return this._httpClient.get<SessionDto[]>(`${url}/${id}`, {
      params: { role: role },
    });
  }
  getSessionById(id: string) {
    const url = SessionController.getSessionById;
    return this._httpClient.get<SessionDto>(`${url}/${id}`);
  }
  scheduleSession(meetingId: number, newDateTime: string) {
    return this._httpClient.put<void>(SessionController.RescheduleSession, {
      meetingId,
      newDateTime,
    });
  }
  Update(id: string, sessionDto: SessionDto) {
    const url = SessionController.Update;
    return this._httpClient.put(`${url}/${id}`, sessionDto);
  }
  SetAsPending(meetingId: number) {
    const url = SessionController.SetAsPending;
    return this._httpClient.put(`${url}/${meetingId}`, {});
  }
}
