import Box from "@mui/material/Box";
import type { Flag } from "@opensystemslab/planx-core/types";

export const FlagBand: React.FC<{
  flag: Flag;
}> = ({ flag }) => {
  return (
    <Box
      sx={(theme) => ({
        backgroundColor: `${flag?.bgColor || theme.vars.palette.grey[800]}`,
        borderBottom: `1px solid ${theme.vars.palette.grey[400]}`,
        width: "100%",
        height: "12px",
      })}
    />
  );
};

export const NoFlagBand: React.FC = () => {
  return (
    <Box
      sx={(theme) => ({
        backgroundColor: theme.vars.palette.grey[700],
        borderBottom: `1px solid ${theme.vars.palette.grey[400]}`,
        width: "100%",
        height: "12px",
      })}
    />
  );
};
