import { newId } from '../../lib/id.mjs';
import { isoNow, isWithinMeetingWindow } from '../../lib/time.mjs';

export class MeetingService {
  constructor({ db, zoom }) {
    this.db = db;
    this.zoom = zoom;
  }

  async createMeeting(creatorId, input) {
    const zoomMeeting = await this.zoom.createMeeting(input);
    const id = newId();
    const timestamp = isoNow();
    await this.db.execute({
      sql: `INSERT INTO zoom_meetings (id,zoom_meeting_id,title,description,start_time,duration_minutes,timezone,meeting_status,created_by,created_at,updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      args: [id, String(zoomMeeting.id), input.title, input.description, input.startIso, input.durationMinutes, input.timezone, 'scheduled', creatorId, timestamp, timestamp]
    });
    return this.getMeeting(id);
  }

  async updateMeeting(id, creatorId, input) {
    const meeting = await this.getMeeting(id);
    if (!meeting || meeting.created_by !== creatorId) throw new Error('Meeting not found');
    await this.zoom.updateMeeting(meeting.zoom_meeting_id, input);
    await this.db.execute({
      sql: 'UPDATE zoom_meetings SET title = ?, description = ?, start_time = ?, duration_minutes = ?, timezone = ?, updated_at = ? WHERE id = ?',
      args: [input.title, input.description, input.startIso, input.durationMinutes, input.timezone, isoNow(), id]
    });
    return this.getMeeting(id);
  }

  async cancelMeeting(id, creatorId) {
    const meeting = await this.getMeeting(id);
    if (!meeting || meeting.created_by !== creatorId) throw new Error('Meeting not found');
    await this.zoom.cancelMeeting(meeting.zoom_meeting_id);
    await this.db.execute({ sql: 'UPDATE zoom_meetings SET meeting_status = ?, updated_at = ? WHERE id = ?', args: ['cancelled', isoNow(), id] });
    return this.getMeeting(id);
  }

  async getMeeting(id) {
    const row = await this.db.execute({ sql: 'SELECT * FROM zoom_meetings WHERE id = ?', args: [id] });
    return row.rows?.[0] ?? null;
  }

  async grantAccess(meetingId, { userId = null, planId = null }) {
    await this.db.execute({ sql: 'INSERT INTO meeting_access (id,meeting_id,user_id,plan_id,created_at) VALUES (?,?,?,?,?)', args: [newId(), meetingId, userId, planId, isoNow()] });
  }

  async hasMeetingAccess(meetingId, user, hasAccess) {
    const meeting = await this.getMeeting(meetingId);
    if (!meeting || meeting.meeting_status !== 'scheduled') return false;
    if (!(await hasAccess(user.id))) return false;
    const row = await this.db.execute({ sql: 'SELECT id FROM meeting_access WHERE meeting_id = ? AND (user_id = ? OR plan_id IN (SELECT plan_id FROM subscriptions WHERE user_id = ? AND status IN (\'active\',\'trialing\',\'past_due\'))) LIMIT 1', args: [meetingId, user.id, user.id] });
    return Boolean(row.rows?.length);
  }

  async joinMeeting(meetingId, user, hasAccess) {
    const meeting = await this.getMeeting(meetingId);
    if (!await this.hasMeetingAccess(meetingId, user, hasAccess)) throw new Error('Meeting access denied');
    if (!isWithinMeetingWindow(isoNow(), meeting.start_time, meeting.duration_minutes)) throw new Error('Meeting is not open for joining');
    return { externalUrl: `https://zoom.us/j/${encodeURIComponent(meeting.zoom_meeting_id)}`, expiresInSeconds: 60 };
  }
}
