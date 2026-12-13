import { screen } from "@testing-library/react";
import { whenApi } from "../test/mockApi";
import { renderPage } from "../test/render";
import { Help } from "./Help";

jest.mock("../api", () => ({ api: jest.fn() }));

test("shows the gift-message policy", async () => {
  whenApi({
    "/api/guides": {
      guides: [
        {
          slug: "gift-message",
          title: "Gift message",
          body: "The gift message limit is 200 characters. Checkout refuses a longer note.",
        },
      ],
    },
  });
  await renderPage(<Help />);

  expect(screen.getByTestId("help-title")).toHaveTextContent("Help");
  expect(screen.getByTestId("help-body-gift-message")).toHaveTextContent("200 characters");
});
