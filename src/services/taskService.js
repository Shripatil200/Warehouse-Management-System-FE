import { PrivateAPI } from "./api";

export const getWaitingTasksQueue = () => PrivateAPI.get("/tasks/queue");
export const createRelocationTask = (data) => PrivateAPI.post("/tasks/relocation", data);
export const cancelTask = (id) => PrivateAPI.post(`/tasks/${id}/cancel`);

// Operator Console APIs
export const startTask = (id) => PrivateAPI.post(`/tasks/${id}/start`);
export const completeTask = (id) => PrivateAPI.post(`/tasks/${id}/complete`);
export const getCurrentTask = () => PrivateAPI.get("/tasks/current");
export const claimTask = (id) => PrivateAPI.post(`/tasks/${id}/claim`);
export const holdTask = (id) => PrivateAPI.post(`/tasks/${id}/hold`);
export const getPendingTasksQueue = () => PrivateAPI.get("/tasks/pending");
