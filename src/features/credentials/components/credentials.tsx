"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { toast } from "sonner";
import {
  EmptyView, EntityContainer, EntityHeader, EntityItem, EntityList,
  EntityPagination, EntitySearch, ErrorView, LoadingView,
} from "@/components/entity-components";
import { aiTextNodes } from "@/features/executions/components/ai-text/config";
import { useEntitySearch } from "@/hooks/use-entity-search";
import { useTRPC } from "@/trpc/client";

const credentialsParams = {
  page: parseAsInteger.withDefault(1),
  search: parseAsString.withDefault(""),
};

export function Credentials() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [params, setParams] = useQueryStates(credentialsParams);
  const { searchValue, onSearchChange } = useEntitySearch({ params, setParams });
  const credentials = useQuery(trpc.credentials.getMany.queryOptions({
    page: Math.max(1, params.page), search: params.search.slice(0, 100),
  }));
  const remove = useMutation(trpc.credentials.remove.mutationOptions({
    onSuccess: async () => {
      await queryClient.invalidateQueries(trpc.credentials.pathFilter());
      toast.success("Credential deleted");
    },
    onError: () => toast.error("Could not delete the credential"),
  }));
  const result = credentials.data;

  return (
    <EntityContainer
      header={<EntityHeader title="Credentials" description="Manage provider API keys."
        newButtonHref="/credentials/new" newButtonLabel="New credential" />}
      search={<EntitySearch value={searchValue} onChange={onSearchChange} placeholder="Search credentials" />}
      pagination={result && <EntityPagination page={result.page} totalPages={result.totalPages}
        disabled={credentials.isFetching} onPageChange={(page) => void setParams({ page })} />}
    >
      {credentials.isPending && <LoadingView message="Loading credentials…" />}
      {credentials.isError && <ErrorView message="Could not load credentials." />}
      {result && (
        <EntityList
          items={result.items}
          getKey={({ id }) => id}
          emptyView={<EmptyView message={params.search ? "No matching credentials." : "No credentials yet."} />}
          renderItem={(item) => {
            const { label, icon: Icon } = aiTextNodes[item.type];
            return (
              <EntityItem
                href={`/credentials/${item.id}`}
                title={item.name}
                subtitle={`${label} · Updated ${formatDistanceToNow(item.updatedAt, { addSuffix: true })}`}
                image={<Icon className="size-5" />}
                onRemove={() => {
                  if (window.confirm(`Delete "${item.name}"? Nodes using it will need another credential.`)) {
                    remove.mutate({ id: item.id });
                  }
                }}
                isRemoving={remove.isPending && remove.variables.id === item.id}
              />
            );
          }}
        />
      )}
    </EntityContainer>
  );
}
