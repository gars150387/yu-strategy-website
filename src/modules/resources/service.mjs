export class ResourceService {
  constructor({ db }) {
    this.db = db;
  }

  async getAuthorizedResource(userId, resourceId, hasAccess) {
    const row = await this.db.execute({ sql: `SELECT r.*, s.status AS subscription_status FROM resources r JOIN subscriptions s ON s.plan_id = r.plan_id WHERE r.id = ? AND s.user_id = ? AND s.status IN ('active','trialing','past_due') LIMIT 1`, args: [resourceId, userId] });
    const resource = row.rows?.[0];
    if (!resource || !(await hasAccess(userId))) return null;
    return { id: resource.id, title: resource.title, description: resource.description, resourceType: resource.resource_type, externalUrl: resource.resource_url, expiresInSeconds: 60 };
  }
}
