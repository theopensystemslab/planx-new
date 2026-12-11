import { screen, waitFor, within } from "@testing-library/react";
// eslint-disable-next-line no-restricted-imports
import type { UserEvent } from "@testing-library/user-event";
import type { FullStore } from "pages/FlowEditor/lib/store";
import { useStore } from "pages/FlowEditor/lib/store";
import server from "test/mockServer";

import { setupTeamMembersScreen } from "./helpers/setupTeamMembersScreen";
import { userEntersExistingUserEmail } from "./helpers/userEntersExistingUserEmail";
import {
  addUserAsTeamEditorHandler,
  getExistingUserHandler,
} from "./mocks/handlers";
import { mockPlatformAdminUser } from "./mocks/users";

let initialState: FullStore;
let user: UserEvent;

describe("when a user enters the email address of an existing user", () => {
  beforeAll(() => (initialState = useStore.getState()));
  afterAll(() => useStore.setState(initialState));

  beforeEach(async () => {
    useStore.setState({
      user: mockPlatformAdminUser,
      teamSlug: "test",
      teamId: 2,
    });

    ({ user } = await setupTeamMembersScreen());
    server.use(getExistingUserHandler(), addUserAsTeamEditorHandler());

    await userEntersExistingUserEmail(user);
  });

  it("asks the user to confirm adding the existing user to the team", async () => {
    expect(
      await screen.findByRole("heading", { name: "Add abc 123 to team?" }),
    ).toBeVisible();
    expect(
      screen.getByText(/An account already exists for that email address/),
    ).toBeVisible();
    expect(screen.queryByLabelText("First name")).not.toBeInTheDocument();
  });

  describe("and confirms", () => {
    beforeEach(async () => {
      const addToTeamButton = await screen.findByRole("button", {
        name: "Add to team",
      });
      await user.click(addToTeamButton);
    });

    it("adds the existing user as a teamEditor to the Team Members table", async () => {
      const membersTable = screen.getByTestId("members-table-add-member");

      await waitFor(() => {
        expect(within(membersTable).getByText(/abc 123/)).toBeInTheDocument();
      });
    });

    it("closes the modal", async () => {
      await waitFor(() => {
        expect(
          screen.queryByTestId("modal-create-user"),
        ).not.toBeInTheDocument();
      });
    });

    it("shows a success message", async () => {
      expect(
        await screen.findByText(/Successfully added user to team/),
      ).toBeInTheDocument();
    });
  });
});
