import ImageIcon from "@mui/icons-material/Image";
import Box from "@mui/material/Box";
import FormLabel from "@mui/material/FormLabel";
import type { RadioProps } from "@mui/material/Radio";
import Radio from "@mui/material/Radio";
import { useRadioGroup } from "@mui/material/RadioGroup";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { Option } from "@planx/components/Option/model";
import React, { useId, useLayoutEffect, useRef, useState } from "react";

export interface Props extends Option {
  onChange: RadioProps["onChange"];
}

interface TextLabelProps extends Props {
  inputId: string;
}

const FallbackImage = styled(Box)(({ theme }) => ({
  alignItems: "center",
  backgroundColor: theme.vars.palette.common.white,
  display: "flex",
  height: "100%",
  justifyContent: "center",
  left: 0,
  objectFit: "contain",
  position: "absolute",
  top: 0,
  width: "100%",
}));

const Image = styled("img")(({ theme }) => ({
  alignItems: "center",
  backgroundColor: theme.vars.palette.common.white,
  display: "flex",
  height: "100%",
  justifyContent: "center",
  left: 0,
  objectFit: "contain",
  position: "absolute",
  top: 0,
  width: "100%",
}));

const ImageLabelRoot = styled(Box)(({ theme }) => ({
  width: "100%",
  marginBottom: theme.spacing(1),
  paddingTop: "100%",
  position: "relative",
  height: 0,
  overflow: "hidden",
  zIndex: 2,
  borderBottom: "none",
}));

const TextLabelRoot = styled(Box)(() => ({
  width: "100%",
  display: "flex",
  flexDirection: "column",
  flexGrow: 1,
}));

const TextLabelContainer = styled(Box)(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  color: theme.vars.palette.text.primary,
  "& + p:not(:empty)": {
    paddingTop: theme.spacing(1),
  },
}));

interface StyledFormLabelProps {
  isSelected: boolean;
}

const StyledFormLabel = styled(FormLabel, {
  shouldForwardProp: (prop) => prop !== "isSelected",
})<StyledFormLabelProps>(({ theme, isSelected }) => ({
  border: "2px solid",
  borderColor: isSelected
    ? theme.vars.palette.primary.main
    : theme.vars.palette.border.main,
  padding: theme.spacing(1),
  cursor: "pointer",
  display: "block",
  height: "100%",
}));

const TextLabel = (props: TextLabelProps): FCReturn => {
  const {
    id,
    inputId,
    onChange,
    data: { text: title, description },
  } = props;
  const [multiline, setMultiline] = useState(false);

  const textContentEl = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (textContentEl.current) {
      const totalHeight = textContentEl.current.offsetHeight;
      // It's possible to calculate the number of lines of text, but we need this
      // to align differently even if there is only one line of text in this
      // component but more in its neighbour
      if (totalHeight > 50) {
        setMultiline(true);
      }
    }
  });

  return (
    <TextLabelRoot
      {...({ ref: textContentEl } as any)}
      sx={{ alignItems: multiline ? "flex-start" : "center", padding: 0.5 }}
    >
      <TextLabelContainer>
        <Radio value={id} onChange={onChange} id={inputId} />
        <Typography sx={{ color: "text.primary" }}>{title}</Typography>
      </TextLabelContainer>
      <Typography variant="body2">{description}</Typography>
    </TextLabelRoot>
  );
};

const ImageLabel = (props: Props): FCReturn => {
  const { img } = props.data;
  const [imgError, setImgError] = useState(!(img && img.length));
  const onError = () => {
    if (!imgError) {
      setImgError(true);
    }
  };

  return (
    <ImageLabelRoot>
      {imgError ? (
        <FallbackImage>
          <ImageIcon />
        </FallbackImage>
      ) : (
        <Image
          src={img}
          onError={onError}
          // Use a null alt to indicate that this image can be ignored by screen readers
          alt=""
        />
      )}
    </ImageLabelRoot>
  );
};

const ImageRadio: React.FC<Props> = (props: Props) => {
  const radioGroupState = useRadioGroup();
  const isSelected = radioGroupState?.value === props.id;
  const inputId = useId();

  return (
    <StyledFormLabel focused={false} isSelected={isSelected} htmlFor={inputId}>
      <ImageLabel {...props} />
      <TextLabel {...props} inputId={inputId} />
    </StyledFormLabel>
  );
};

export default ImageRadio;
