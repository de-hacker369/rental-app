import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/button";
import { ContractPage } from "@/components/contract";
import { PageTitle } from "@/components/page-title";
import { getContract } from "@/lib/contracts";
import { isId } from "@/lib/payment";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { firstName } from "@/lib/words";

type Props = { params: Promise<{ id: string }> };

async function read({ params }: Props) {
  await only("owner");
  const { id } = await params;
  return isId(id) ? getContract(id) : null;
}

/** The title is also the name of the PDF. */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const contract = await read(props);
  return { title: contract ? `Contract ${firstName(contract.tenant)}, ${homePlace(contract)}` : "Contract" };
}

export default async function OwnerContract(props: Props) {
  const contract = await read(props);
  if (!contract) notFound(); // the same answer for a contract that does not exist and one of another owner
  return (
    <>
      <div className="print:hidden">
        <BackLink href="/owner/contracts" label="Back to all contracts" />
      </div>
      <div className="print:hidden">
        <PageTitle title={`${firstName(contract.tenant)}'s contract`}>{homePlace(contract)}</PageTitle>
      </div>
      <ContractPage contract={contract} path={`/owner/contracts/${contract.id}`} />
    </>
  );
}
