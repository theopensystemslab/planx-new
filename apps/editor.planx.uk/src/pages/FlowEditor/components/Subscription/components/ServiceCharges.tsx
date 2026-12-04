import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import { styled } from "@mui/material/styles";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell, { tableCellClasses } from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { getQuarter } from "date-fns";
import React, { useState } from "react";
import { FONT_WEIGHT_SEMI_BOLD } from "theme";
import { EmptyState } from "ui/editor/EmptyState";
import SettingsSection from "ui/editor/SettingsSection";
import Caret from "ui/icons/Caret";

import type { ContractType } from "../../Settings/Team/Advanced/ContractType/types";
import type { SubscriptionProps } from "../types";
import {
  downloadServiceChargesCsv,
  formatUKFiscalYear,
  getUKFiscalYear,
  getUKFiscalYearQuarter,
  quarterlyInvoiceDates,
  sumServiceCharges,
} from "../utils";

export const ServiceCharges = ({
  serviceCharges,
  contract,
}: SubscriptionProps & { contract: ContractType }) => {
  if (contract === "opt_out_sc") {
    return (
      <SettingsSection background>
        <Typography variant="h3" component="h4" gutterBottom>
          Service charges
        </Typography>
        <Typography
          variant="body2"
          gutterBottom
          sx={{
            color: "text.secondary",
          }}
        >
          Service charges are automatically disabled in this workspace based on
          your contract. Contact the Plan✕ team to enable them
        </Typography>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection background>
      <Typography variant="h3" component="h4" gutterBottom>
        Service charges
      </Typography>
      <Typography
        variant="body2"
        gutterBottom
        sx={{
          color: "text.secondary",
        }}
      >
        Summary of service charges collected
      </Typography>
      {serviceCharges.length > 0 ? (
        <ActiveServiceCharges serviceCharges={serviceCharges} />
      ) : (
        <EmptyState size="small" title="No service charges found" />
      )}
    </SettingsSection>
  );
};

const ActiveServiceCharges = ({ serviceCharges }: SubscriptionProps) => {
  // "Active year" is the latest year for which your team has collected service charges
  const years = Array.from(new Set(serviceCharges.map((sc) => sc.fiscalYear)));
  const [activeYear, setActiveYear] = useState<number>(years[0]);

  const serviceChargesInActiveYear = serviceCharges.filter(
    (sc) => sc.fiscalYear === activeYear,
  );

  return (
    <>
      <Typography variant="h4" component="h5" sx={{ mt: 2 }} gutterBottom>
        Service charges this quarter
      </Typography>
      <ThisQuarterServiceChargeCard serviceCharges={serviceCharges} />
      <Typography variant="h4" component="h5" sx={{ mt: 2 }} gutterBottom>
        Total service charges collected
      </Typography>
      <AnnualServiceChargeCards
        serviceCharges={serviceCharges}
        years={years}
        activeYear={activeYear}
        setActiveYear={setActiveYear}
      />
      <Box
        sx={{
          mt: 2,
          border: (theme) => `1px solid ${theme.vars.palette.border.main}`,
          backgroundColor: (theme) => theme.vars.palette.background.default,
        }}
      >
        <ServiceChargesByQuarterAccordion
          serviceCharges={serviceChargesInActiveYear}
        />
        <ServiceChargesByMonthAccordion
          serviceCharges={serviceChargesInActiveYear}
        />
        <ServiceChargeByFlowAccordion
          serviceCharges={serviceChargesInActiveYear}
        />
      </Box>
      <Box sx={{ mt: 2, textAlign: "right" }}>
        <Button
          variant="contained"
          color="primary"
          onClick={() =>
            downloadServiceChargesCsv(
              serviceChargesInActiveYear,
              `planx-service-charges-${activeYear}.csv`,
            )
          }
        >
          <Typography variant="body2">
            {"Download service charge payment records (.csv)"}
          </Typography>
        </Button>
      </Box>
    </>
  );
};

const ThisQuarterServiceChargeCard = ({
  serviceCharges,
}: SubscriptionProps) => {
  // "This quarter" is relative to when you access this page
  const thisQuarter = getUKFiscalYearQuarter(getQuarter(new Date()));
  const thisFiscalYear = getUKFiscalYear(thisQuarter, new Date().getFullYear());

  return (
    <Box
      sx={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(min(180px, 100%), 1fr))",
        gap: 2,
      }}
    >
      <Card>
        <CardActionArea
          sx={{
            height: "100%",
            border: (theme) => `1px solid ${theme.vars.palette.border.main}`,
            backgroundColor: (theme) => theme.vars.palette.background.default,
          }}
          disabled
        >
          <CardContent sx={{ height: "100%" }}>
            <Typography variant="h3" component="div" gutterBottom>
              {`Q${thisQuarter} ${formatUKFiscalYear(thisFiscalYear)}`}
            </Typography>
            <Typography variant="body2" sx={{ mt: 2 }}>
              <strong>
                {sumServiceCharges(
                  serviceCharges.filter((sc) => sc.quarter === thisQuarter),
                )}
              </strong>
              {` to-date due ${quarterlyInvoiceDates[thisQuarter]}`}
            </Typography>
          </CardContent>
        </CardActionArea>
      </Card>
    </Box>
  );
};

interface AnnualServiceChargeCardProps extends SubscriptionProps {
  years: number[];
  activeYear: number;
  setActiveYear: React.Dispatch<React.SetStateAction<number>>;
}

const AnnualServiceChargeCards = ({
  serviceCharges,
  years,
  activeYear,
  setActiveYear,
}: AnnualServiceChargeCardProps) => (
  <Box
    sx={{
      width: "100%",
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(min(180px, 100%), 1fr))",
      gap: 2,
    }}
  >
    {years.map((year) => (
      <Card key={year}>
        <CardActionArea
          onClick={() => setActiveYear(year)}
          data-active={activeYear === year ? "" : undefined}
          sx={{
            height: "100%",
            border: (theme) => `1px solid ${theme.vars.palette.border.main}`,
            "&[data-active]": {
              borderBottom: (theme) =>
                `5px solid ${theme.vars.palette.info.main}`,
              backgroundColor: (theme) => theme.vars.palette.background.default,
              "&:hover": {
                backgroundColor: "action.selectedHover",
              },
            },
          }}
          disableRipple
          disableTouchRipple
        >
          <CardContent sx={{ height: "100%" }}>
            <Typography variant="h3" component="div" gutterBottom>
              {formatUKFiscalYear(year)}
            </Typography>
            <Typography variant="body2" sx={{ mt: 2 }}>
              <strong>
                {sumServiceCharges(
                  serviceCharges.filter((sc) => sc.fiscalYear === year),
                )}
              </strong>
              {` ${new Date().getFullYear() === year ? `year-to-date` : `total`}`}
            </Typography>
          </CardContent>
        </CardActionArea>
      </Card>
    ))}
  </Box>
);

const ServiceChargesByQuarterAccordion = ({
  serviceCharges,
}: SubscriptionProps) => {
  const quarters = Array.from(new Set(serviceCharges.map((sc) => sc.quarter)));

  return (
    <Accordion defaultExpanded>
      <AccordionSummary
        expandIcon={<Caret />}
        aria-controls="by-quarter-content"
        id="by-quarter-header"
      >
        <Typography component="span" sx={{ fontWeight: FONT_WEIGHT_SEMI_BOLD }}>
          By quarter
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <TableContainer>
          <StyledTable>
            <Header />
            <TableBody>
              {quarters.map((q) => (
                <StyledTableRow key={q}>
                  <TableCell>{`Q${q}`}</TableCell>
                  <TableCell align="right">
                    {sumServiceCharges(
                      serviceCharges.filter((sc) => sc.quarter === q),
                    )}
                  </TableCell>
                </StyledTableRow>
              ))}
              <TotalRow serviceCharges={serviceCharges} />
            </TableBody>
          </StyledTable>
        </TableContainer>
      </AccordionDetails>
    </Accordion>
  );
};

const ServiceChargesByMonthAccordion = ({
  serviceCharges,
}: SubscriptionProps) => {
  const months = Array.from(new Set(serviceCharges.map((sc) => sc.monthText)));

  return (
    <Accordion>
      <AccordionSummary
        expandIcon={<Caret />}
        aria-controls="by-month-content"
        id="by-month-header"
      >
        <Typography component="span" sx={{ fontWeight: FONT_WEIGHT_SEMI_BOLD }}>
          By month
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <TableContainer>
          <StyledTable>
            <Header />
            <TableBody>
              {months.map((m) => (
                <StyledTableRow key={m}>
                  <TableCell>{m}</TableCell>
                  <TableCell align="right">
                    {sumServiceCharges(
                      serviceCharges.filter((sc) => sc.monthText === m),
                    )}
                  </TableCell>
                </StyledTableRow>
              ))}
              <TotalRow serviceCharges={serviceCharges} />
            </TableBody>
          </StyledTable>
        </TableContainer>
      </AccordionDetails>
    </Accordion>
  );
};

const ServiceChargeByFlowAccordion = ({
  serviceCharges,
}: SubscriptionProps) => {
  const flows = Array.from(new Set(serviceCharges.map((sc) => sc.flowName)));

  return (
    <Accordion>
      <AccordionSummary
        expandIcon={<Caret />}
        aria-controls="by-service-content"
        id="by-service-header"
      >
        <Typography component="span" sx={{ fontWeight: FONT_WEIGHT_SEMI_BOLD }}>
          By service
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <TableContainer>
          <StyledTable>
            <Header />
            <TableBody>
              {flows.map((f) => (
                <StyledTableRow key={f}>
                  <TableCell>{f}</TableCell>
                  <TableCell align="right">
                    {sumServiceCharges(
                      serviceCharges.filter((sc) => sc.flowName === f),
                    )}
                  </TableCell>
                </StyledTableRow>
              ))}
              <TotalRow serviceCharges={serviceCharges} />
            </TableBody>
          </StyledTable>
        </TableContainer>
      </AccordionDetails>
    </Accordion>
  );
};

const StyledTable = styled(Table)(() => ({
  [`& .${tableCellClasses.root}`]: {
    paddingLeft: 0,
    paddingRight: 0,
  },
}));

const StyledHeaderRow = styled(TableRow)(({ theme }) => ({
  background: theme.vars.palette.background.paper,
  [`& .${tableCellClasses.root}`]: {
    fontWeight: FONT_WEIGHT_SEMI_BOLD,
  },
}));

export const StyledTableRow = styled(TableRow)(({ theme }) => ({
  background: theme.vars.palette.background.default,
  "&:nth-of-type(even)": {
    background: theme.vars.palette.background.paper,
  },
}));

const Header = () => (
  <TableHead>
    <StyledHeaderRow>
      <TableCell></TableCell>
      <TableCell align="right">Amount (excl VAT)</TableCell>
    </StyledHeaderRow>
  </TableHead>
);

const TotalRow = ({ serviceCharges }: SubscriptionProps) => (
  <StyledTableRow>
    <TableCell>
      <strong>Total</strong>
    </TableCell>
    <TableCell align="right">
      <strong>{sumServiceCharges(serviceCharges)}</strong>
    </TableCell>
  </StyledTableRow>
);
