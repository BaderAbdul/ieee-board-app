import { NextResponse } from 'next/server';
import { google } from 'googleapis';

// Parse the private key because Firebase/Vercel env vars might escape newlines
const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
const calendarId = process.env.GOOGLE_CALENDAR_ID;

const auth = new google.auth.JWT(
  clientEmail,
  undefined,
  privateKey,
  ['https://www.googleapis.com/auth/calendar.events'] // Scopes
);

const calendar = google.calendar({ version: 'v3', auth });

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const timeMin = searchParams.get('timeMin') || (new Date()).toISOString();
    const timeMax = searchParams.get('timeMax');

    const res = await calendar.events.list({
      calendarId: calendarId,
      timeMin: timeMin,
      ...(timeMax ? { timeMax: timeMax } : {}),
      maxResults: 100,
      singleEvents: true,
      orderBy: 'startTime',
    });

    const events = res.data.items || [];
    
    // Format events for FullCalendar
    const formattedEvents = events.map((event) => ({
      id: event.id,
      title: event.summary,
      start: event.start?.dateTime || event.start?.date,
      end: event.end?.dateTime || event.end?.date,
      description: event.description,
      location: event.location,
      allDay: !!event.start?.date,
    }));

    return NextResponse.json({ events: formattedEvents });
  } catch (error: any) {
    console.error('Error fetching calendar events:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, start, end, description, location, allDay } = body;

    if (!title || !start) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const eventParams: any = {
      summary: title,
      description: description || '',
      location: location || '',
    };

    if (allDay) {
      // Format as YYYY-MM-DD
      eventParams.start = { date: start.split('T')[0] };
      // End date for allDay in Google Calendar is exclusive
      const endDate = end ? new Date(end) : new Date(start);
      if (!end) endDate.setDate(endDate.getDate() + 1);
      eventParams.end = { date: endDate.toISOString().split('T')[0] };
    } else {
      eventParams.start = { dateTime: start };
      eventParams.end = { dateTime: end || start };
    }

    const res = await calendar.events.insert({
      calendarId: calendarId,
      requestBody: eventParams,
    });

    return NextResponse.json({ success: true, event: res.data });
  } catch (error: any) {
    console.error('Error adding calendar event:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
