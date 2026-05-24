import { PrivateAPI } from "./api";

export const getWaitingTasksQueue = () => PrivateAPI.get("/tasks/queue");
export const createRelocationTask = (data) => PrivateAPI.post("/tasks/relocation", data);
export const cancelTask = (id) => PrivateAPI.post(`/tasks/${id}/cancel`);
