import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { CreateParentDto, ParentDto, UpdateParentDto } from "app/modules/models/parent.dto";
import { ParentController } from "../controllers/parent.controller";

@Injectable({
  providedIn: "root",
})
export class ParentService {
  private _httpClient = inject(HttpClient);

  getParents() {
    return this._httpClient.get<ParentDto[]>(ParentController.Parents);
  }

  getParentById(parentId: string) {
    return this._httpClient.get<ParentDto>(`${ParentController.Parents}/${encodeURIComponent(parentId)}`);
  }

  updateParent(parentId: string, parent: UpdateParentDto) {
    return this._httpClient.put(`${ParentController.Parents}/${encodeURIComponent(parentId)}`, parent);
  }

  delete(parentId: string) {
    return this._httpClient.delete(`${ParentController.Delete}/${parentId}`);
  }

  createParent(parent: CreateParentDto) {
    return this._httpClient.post(ParentController.CreateParent, parent);
  }
}
