import { Dialog, DialogContent, DialogTitle, Snackbar } from "@material-ui/core";
import React, { useState } from "react";
import { Button } from "../global/Button";
import { useTranslation } from "react-i18next";
import { mainColors } from "../../utils/theme";
import { QuestionForm } from "../QuestionForm";

interface Props {
  color?: string;
}

export const FeedbackForm = ({ color = mainColors.orange }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSnackBar, setIsSnackBar] = useState(false);
  const { t } = useTranslation("translation");

  return (
    <>
      <Dialog fullWidth maxWidth="sm" open={isOpen} onClose={() => setIsOpen(false)}>
        <DialogTitle>{t("feedback.sendFeedback")}</DialogTitle>
        <DialogContent style={{ paddingBottom: 20 }}>
          <QuestionForm
            color={color}
            onSent={() => {
              setIsOpen(false);
              setIsSnackBar(true);
            }}
          />
        </DialogContent>
      </Dialog>
      <Snackbar
        anchorOrigin={{
          vertical: "top",
          horizontal: "center",
        }}
        open={isSnackBar}
        autoHideDuration={3000}
        onClose={() => setIsSnackBar(false)}
        message={t("feedback.thanks")}
      />
      <Button color={color} onClick={() => setIsOpen(true)}>
        {t("feedback.haveAQuestion")}
      </Button>
    </>
  );
};
