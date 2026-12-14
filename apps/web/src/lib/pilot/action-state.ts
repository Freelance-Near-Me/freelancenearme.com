export type PilotActionState = {
  message: string | null;
  issues: { field: string; message: string }[];
};

export const initialPilotActionState: PilotActionState = { message: null, issues: [] };
