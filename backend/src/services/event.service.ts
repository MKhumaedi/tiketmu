import { getJakartaStartOfDay, getJakartaEndOfDay } from '../lib/date';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

export const eventSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  date: z.union([z.string(), z.date()]).transform((val) => new Date(val)),
  location: z.string().min(1),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  price: z.number().min(0),
  capacity: z.number().int().min(1),
  image: z.string().url(),
  category: z.string(), // More lenient than enum for sync
  status: z.enum(['DRAFT', 'LIVE', 'ENDED']).default('DRAFT'),
  visibility: z.enum(['PUBLIC', 'PREMIUM']).default('PUBLIC'),
  isFeatured: z.boolean().default(false),
  ticketTiers: z.array(z.object({
    name: z.string().min(1),
    description: z.string().nullable().optional(),
    price: z.number().min(0),
    quantity: z.number().int().min(1),
    benefits: z.any().optional(),
    colorTheme: z.string().nullable().optional(),
    isFeatured: z.boolean().default(false),
    salesStart: z.union([z.string(), z.date(), z.null()]).optional().transform(s => s ? new Date(s) : undefined),
    salesEnd: z.union([z.string(), z.date(), z.null()]).optional().transform(s => s ? new Date(s) : undefined),
  })).optional(),
}).strip();

export const updateEventSchema = eventSchema.partial().omit({
  // Omitting fields that should not be updated directly through this schema
});

class EventService {
  async getAll(filters?: { status?: string; category?: string; search?: string }) {
    const where: any = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.category && filters.category !== 'All') where.category = filters.category;
    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { location: { contains: filters.search, mode: 'insensitive' } },
        { category: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      include: { 
        organizer: { select: { name: true, id: true } },
        ticketTiers: true,
        _count: { select: { tickets: true } }
      },
      orderBy: { date: 'asc' },
    });

    return events.map(event => ({
      ...event,
      sold: event._count.tickets
    }));
  }

  async getTrending() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Fetch all LIVE events with their total tickets and recent tickets
    const events = await prisma.event.findMany({
      where: { status: 'LIVE' },
      include: {
        ticketTiers: true,
        _count: {
          select: { tickets: true }
        },
        tickets: {
          where: {
            purchasedAt: {
              gte: sevenDaysAgo
            }
          },
          select: {
            id: true
          }
        }
      }
    });

    const eventsWithScore = events.map(event => {
      const totalSales = event._count.tickets;
      const recentSales = event.tickets.length;
      const score = totalSales + (recentSales * 2);
      
      return {
        id: event.id,
        title: event.title,
        date: event.date,
        image: event.image,
        category: event.category,
        location: event.location,
        price: event.price,
        sold: totalSales,
        trendingScore: score
      };
    });

    // Sort by trendingScore DESC and return top 3
    return eventsWithScore
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, 3);
  }

  async getById(id: string) {
    const event = await prisma.event.findUnique({
      where: { id },
      include: { 
        organizer: { select: { name: true, id: true } },
        ticketTiers: true,
        _count: { select: { tickets: true } }
      },
    });
    if (!event) throw new Error('Event not found');
    return {
      ...event,
      sold: event._count.tickets
    };
  }

  async create(data: any, organizerId: string) {
    try {
      // Striking out passthrough fields by using parse on a schema that doesn't have .passthrough()
      const eventDataParsed = eventSchema.parse(data);
      
      const { 
        ticketTiers, 
        ...eventData 
      } = eventDataParsed as any;
      
      return await prisma.event.create({
        data: {
          ...eventData,
          organizerId,
          ticketTiers: ticketTiers ? {
            create: ticketTiers
          } : undefined
        },
        include: { ticketTiers: true }
      });
    } catch (err: any) {
      console.error('[EventService] Create failed:', err);
      throw err;
    }
  }

  async update(id: string, data: any, userId?: string, userRole?: string) {
    try {
      const existingEvent = await prisma.event.findUnique({ where: { id } });
      if (!existingEvent) throw new Error('Event not found');
      
      if (userId && userRole !== 'ADMIN' && existingEvent.organizerId !== userId) {
        throw new Error('Unauthorized: You can only modify your own events');
      }

      // Strip unknown fields by using parse
      const eventDataParsed = updateEventSchema.parse(data);
      
      const { 
        ticketTiers, 
        ...eventData 
      } = eventDataParsed as any;
      
      return await prisma.$transaction(async (tx) => {
        if (ticketTiers) {
          await tx.ticketTier.deleteMany({ where: { eventId: id } });
        }

        return await tx.event.update({
          where: { id },
          data: {
            ...eventData,
            ticketTiers: ticketTiers ? {
              create: ticketTiers
            } : undefined
          },
          include: { ticketTiers: true }
        });
      });
    } catch (err: any) {
      console.error('[EventService] Update failed:', err);
      throw err;
    }
  }

  async delete(id: string, userId?: string, userRole?: string) {
    const existingEvent = await prisma.event.findUnique({ where: { id } });
    if (!existingEvent) throw new Error('Event not found');

    if (userId && userRole !== 'ADMIN' && existingEvent.organizerId !== userId) {
      throw new Error('Unauthorized: You can only delete your own events');
    }

    return await prisma.event.delete({
      where: { id },
    });
  }

  async getSpotlight() {
    const now = new Date();
    const todayStart = getJakartaStartOfDay(now);
    const todayEnd = getJakartaEndOfDay(now);

    // 1. Try to find events today
    let events = await prisma.event.findMany({
      where: {
        status: 'LIVE',
        date: {
          gte: todayStart,
          lte: todayEnd
        }
      },
      include: { ticketTiers: true },
      orderBy: { date: 'asc' }
    });

    let type: 'TODAY' | 'UPCOMING' = 'TODAY';

    // 2. If no today events, find upcoming
    if (events.length === 0) {
      type = 'UPCOMING';
      events = await prisma.event.findMany({
        where: {
          status: 'LIVE',
          date: {
            gt: now
          }
        },
        include: { ticketTiers: true },
        orderBy: { date: 'asc' },
        take: 5
      });
    }

    return {
      type,
      events
    };
  }
}

export const eventService = new EventService();
