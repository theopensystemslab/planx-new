import { screen, within } from "@testing-library/react";
// eslint-disable-next-line no-restricted-imports
import type { UserEvent } from "@testing-library/user-event";

import { userEntersInput } from "./userEntersInput";

export const userEntersExistingUserEmail = async (user: UserEvent) => {
  const teamMembersTable = screen.getByTestId("team-members");
  const addMemberButton =
    await within(teamMembersTable).findByText("Add a new member");
  await user.click(addMemberButton);

  const addMemberModal = await screen.findByTestId("modal-create-user");

  await userEntersInput(
    "Email address",
    "123abc@email.com",
    addMemberModal,
    user,
  );
  const continueButton = await screen.findByTestId("modal-create-user-button");
  await user.click(continueButton);
};
