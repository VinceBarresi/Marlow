import { screen } from "@testing-library/react";
import { whenApi } from "../test/mockApi";
import { renderPage } from "../test/render";
import { Admin } from "./Admin";

jest.mock("../api", () => ({ api: jest.fn() }));

test("asks a signed-out visitor to sign in", async () => {
  whenApi();
  await renderPage(<Admin />);
  expect(screen.getByTestId("admin-status")).toHaveTextContent("Sign in");
  expect(screen.getByTestId("admin-sign-in")).toHaveAttribute("href", "/login");
  expect(screen.queryByTestId("admin-assistant-input")).not.toBeInTheDocument();
});

test("tells a customer this page is admin only", async () => {
  whenApi({
    "/api/me": {
      user: {
        id: "user-1",
        email: "customer@marlow.test",
        name: "Mina Adler",
        role: "customer",
      },
    },
  });
  await renderPage(<Admin />);
  expect(screen.getByTestId("admin-status")).toHaveTextContent("Admin only");
  expect(screen.queryByTestId("admin-console")).not.toBeInTheDocument();
  expect(screen.queryByTestId("admin-assistant-input")).not.toBeInTheDocument();
});

test("lets staff open a read-only console and hides the assistant", async () => {
  whenApi({
    "/api/me": {
      user: { id: "user-2", email: "staff@marlow.test", name: "Jordan Walsh", role: "staff" },
    },
  });
  await renderPage(<Admin />);
  expect(screen.getByTestId("admin-status")).toHaveTextContent("read the database console");
  expect(screen.getByTestId("admin-console")).toHaveAttribute("href", "http://127.0.0.1:4003");
  expect(screen.queryByTestId("admin-assistant-input")).not.toBeInTheDocument();
});

test("links to the database console and the store and role editors", async () => {
  whenApi({
    "/api/me": {
      user: {
        id: "user-3",
        email: "admin@marlow.test",
        name: "Avery Chen",
        role: "admin",
      },
    },
  });
  await renderPage(<Admin />);

  expect(screen.getByTestId("admin-name")).toHaveTextContent("admin@marlow.test");
  expect(screen.getByTestId("admin-console")).toHaveAttribute("href", "http://127.0.0.1:4003");
  expect(screen.getByTestId("admin-locations")).toHaveAttribute("href", "/locations");
  expect(screen.getByTestId("admin-jobs")).toHaveAttribute("href", "/careers");
  expect(screen.getByTestId("admin-assistant-input")).toBeInTheDocument();
});
