import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { Route } from "@/routes/dashboard.$budgetId";
import { Link } from "@tanstack/react-router";
import type { Id } from "@shared/domain";
import { useView } from "@/data/views";
import { stripFromViewId, type BudgetListSearch } from "@/lib/budgetListSearch";

type Props = {
  currentPageTitle: string;
};

const CurrentPageItem = (props: { title: string }) => (
  <BreadcrumbItem className="min-w-0">
    <BreadcrumbPage className="truncate">{props.title}</BreadcrumbPage>
  </BreadcrumbItem>
);

const DefaultBudgetsBreadcrumb = (props: {
  currentPageTitle: string;
  listSearch: BudgetListSearch;
}) => (
  <Breadcrumb className="min-w-0">
    <BreadcrumbList className="flex-nowrap">
      <BreadcrumbItem className="shrink-0">
        <BreadcrumbLink
          render={<Link to="/dashboard" search={props.listSearch} />}
        >
          Budgets
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbSeparator className="shrink-0" />
      <CurrentPageItem title={props.currentPageTitle} />
    </BreadcrumbList>
  </Breadcrumb>
);

export const BudgetBreadcrumb = (props: Props) => {
  const currentSearch = Route.useSearch();
  const listSearch = stripFromViewId(currentSearch);
  const fromViewId = currentSearch.fromViewId;

  if (fromViewId) {
    return (
      <ViewBudgetBreadcrumb
        currentPageTitle={props.currentPageTitle}
        listSearch={listSearch}
        fromViewId={fromViewId}
      />
    );
  }

  return (
    <DefaultBudgetsBreadcrumb
      currentPageTitle={props.currentPageTitle}
      listSearch={listSearch}
    />
  );
};

const ViewBudgetBreadcrumb = (props: {
  currentPageTitle: string;
  listSearch: BudgetListSearch;
  fromViewId: string;
}) => {
  const { currentPageTitle, listSearch, fromViewId } = props;
  const { data: viewData } = useView(fromViewId as Id<"budgetViews">);

  if (viewData !== undefined && viewData.view === null) {
    return (
      <DefaultBudgetsBreadcrumb
        currentPageTitle={currentPageTitle}
        listSearch={listSearch}
      />
    );
  }

  if (viewData?.view) {
    return (
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem className="shrink-0">
            <BreadcrumbLink render={<Link to="/dashboard/views" />}>
              Views
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="shrink-0" />
          <BreadcrumbItem className="max-w-[40%] min-w-0 shrink-0">
            <BreadcrumbLink
              className="flex min-w-0"
              render={
                <Link
                  to="/dashboard/views/$id"
                  params={{ id: fromViewId }}
                  search={listSearch}
                />
              }
            >
              <span className="truncate">{viewData.view.title}</span>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="shrink-0" />
          <CurrentPageItem title={currentPageTitle} />
        </BreadcrumbList>
      </Breadcrumb>
    );
  }

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem className="shrink-0">
          <BreadcrumbLink render={<Link to="/dashboard/views" />}>
            Views
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="shrink-0" />
        <BreadcrumbItem className="flex min-h-6 shrink-0 items-center">
          <Skeleton className="h-4 w-24" />
        </BreadcrumbItem>
        <BreadcrumbSeparator className="shrink-0" />
        <CurrentPageItem title={currentPageTitle} />
      </BreadcrumbList>
    </Breadcrumb>
  );
};
