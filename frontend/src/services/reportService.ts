import { authService } from "./authService";
import { buildApiUrl } from "./config";

export interface Report {
  id: string;
  title: string;
  date: string;
  author: string;
  type: string;
}

export const reportService = {
  async getReports(): Promise<Report[]> {
    const token = authService.getToken();
    const response = await fetch(buildApiUrl("/reports"), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch reports");
    }

    const data = await response.json();
    return data;
  },
};
