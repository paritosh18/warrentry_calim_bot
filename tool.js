import { users } from "./data.js";

export async function getProductbyNumber(regNo) {

    const product = users[regNo]
    if (!product) return "NO user found with this NUmber"

    const active = product.filter(
        (p) => new Date(p.warrantyTill) > new Date() && !p.claimed
    );
    if (active.length === 0) return "No warrenty Found. ";

    return active.map((p) => `${p.id}) ${p.name} (till ${p.warrantyTill})`).join("\n");
}

export async function claimWarranty(regNo, ProductId) {
    const user = users[regNo];
    if (!user) return "Invalid User or user not Found"
    const product = user.find((p) => p.id === Number(ProductId));
    if (!product) return "⚠️ Invalid product ID.";
    if (product.claimed) return "✅ Warranty already claimed.";

    // Mark as claimed
    product.claimed = true;
    // If there was a refunded flag, clear it on claim
    if (product.refunded) delete product.refunded;

    return `✅ Warranty claimed for ${product.name}.`;
}


export async function refundProduct(regNo, ProductId) {
    const user = users[regNo];
    if (!user) return "Invalid User or user not Found"
    const product = user.find((p) => p.id === Number(ProductId));
    if (!product) return "⚠️ Invalid product ID.";

    if (product.refunded) return "ℹ️ Refund already processed.";

    // Process refund — mark refunded. We keep the claimed flag as-is so records remain clear.
    product.refunded = true;

    return `💸 Refund processed for ${product.name}.`;
}

export async function requestRefund(regNo, ProductId) {
    const user = users[regNo];
    if (!user) return "Invalid User or user not Found"
    const product = user.find((p) => p.id === Number(ProductId));
    if (!product) return "⚠️ Invalid product ID.";

    if (product.refunded) return "ℹ️ Refund already processed.";

    // Mark as pending refund (so UI or later logic can inspect)
    product.pendingRefund = true;

    // Return a structured interrupt object that the CLI can use to request human approval
    return {
        interrupt: true,
        id: `${regNo}-${ProductId}-${Date.now()}`,
        value: {
            actionRequests: [
                {
                    description: `Refund pending approval for ${product.name} (product id: ${product.id})`,
                },
            ],
            reviewConfigs: [
                {
                    allowedDecisions: ['approve', 'reject'],
                },
            ],
            product,
        },
    };
}


