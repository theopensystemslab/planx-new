import { fireEvent, screen, waitFor } from "@testing-library/react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { setup } from "test/utils";
import { vi } from "vitest";

import SetValueComponent from "./Editor";

describe("SetValueComponent - Editor Modal", () => {
  it("renders", async () => {
    await setup(
      <DndProvider backend={HTML5Backend}>
        <SetValueComponent id="test" />
      </DndProvider>,
    );
    expect(screen.getByText("Passport field name")).toBeInTheDocument();
  });

  it("throws an error for missing data field", async () => {
    const handleSubmit = vi.fn();
    await setup(
      <DndProvider backend={HTML5Backend}>
        <SetValueComponent id="test" handleSubmit={handleSubmit} />
      </DndProvider>,
    );

    fireEvent.submit(screen.getByRole("form"));

    expect(await screen.findByText(/Enter a data field/)).toBeVisible();
  });

  it("requires a value for replace", async () => {
    // Set Value is by default on 'Replace' mode
    const handleSubmit = vi.fn();
    await setup(
      <DndProvider backend={HTML5Backend}>
        <SetValueComponent id="test" handleSubmit={handleSubmit} />
      </DndProvider>,
    );

    fireEvent.submit(screen.getByRole("form"));

    expect(await screen.findByText(/Enter a value/)).toBeVisible();
  });

  it("requires a value for append", async () => {
    const handleSubmit = vi.fn();
    const { user } = await setup(
      <DndProvider backend={HTML5Backend}>
        <SetValueComponent id="test" handleSubmit={handleSubmit} />
      </DndProvider>,
    );
    const appendRadio = screen.getByText("Append");
    await user.click(appendRadio);
    fireEvent.submit(screen.getByRole("form"));

    expect(await screen.findByText(/Enter a value/)).toBeVisible();
  });

  it("requires a value for removeOne", async () => {
    const handleSubmit = vi.fn();
    const { user } = await setup(
      <DndProvider backend={HTML5Backend}>
        <SetValueComponent id="test" handleSubmit={handleSubmit} />
      </DndProvider>,
    );
    const removeOneRadio = screen.getByText("Remove single value");
    await user.click(removeOneRadio);
    fireEvent.submit(screen.getByRole("form"));

    expect(await screen.findByText(/Enter a value/)).toBeVisible();
  });

  it("does not require a value for removeAll", async () => {
    const handleSubmit = vi.fn();
    const { user } = await setup(
      <DndProvider backend={HTML5Backend}>
        <SetValueComponent id="test" handleSubmit={handleSubmit} />
      </DndProvider>,
    );
    const dataField = screen.getByRole("combobox", { name: "Data field" });
    await user.type(dataField, "address");

    const removeAllRadio = screen.getByText("Remove all values");
    await user.click(removeAllRadio);
    expect(screen.queryByText("Field value")).not.toBeInTheDocument();

    fireEvent.submit(screen.getByRole("form"));

    await waitFor(() => expect(handleSubmit).toHaveBeenCalled());
    expect(screen.queryByText(/Enter a value/)).not.toBeInTheDocument();
  });
});
