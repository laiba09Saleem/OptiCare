import { authService } from "./authService";
import { buildApiUrl } from "./config";

export interface Patient {
  id: string;
  name: string;
  bed: string;
  department?: string;
  bpm?: string;
  temp?: string;
  spo2?: string;
  clinicalStatus: "Critical" | "Stable" | "Recovering";
  age: number;
  lastCheckIn: string;
  subscriptionExpiry: string;
}

export const patientService = {
  async getPatients(): Promise<Patient[]> {
    const token = authService.getToken();
    const response = await fetch(buildApiUrl("/patients"), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      let errorText = `Failed to fetch patients (${response.status})`;
      try {
        const errorBody = await response.json();
        if (errorBody?.detail) {
          errorText = `Failed to fetch patients: ${errorBody.detail}`;
        }
      } catch {
        // ignore parse errors
      }
      throw new Error(errorText);
    }

    return response.json();
  },
};
