import { firstValueFrom, take } from 'rxjs';
import { ContentEventsService } from './content-events.service';

describe('ContentEventsService', () => {
  it('emits content change event when notify is called', async () => {
    const service = new ContentEventsService();
    const nextEventPromise = firstValueFrom(service.stream(60_000).pipe(take(1)));

    service.notify('brands');

    const event = await nextEventPromise;
    expect(event.type).toBeUndefined();
    expect(event.data).toEqual({
      resource: 'brands',
      updatedAt: expect.any(String),
    });

    service.onModuleDestroy();
  });

  it('emits posts resource when notify("posts") is called', async () => {
    const service = new ContentEventsService();
    const nextEventPromise = firstValueFrom(service.stream(60_000).pipe(take(1)));

    service.notify('posts');

    const event = await nextEventPromise;
    expect(event.data).toMatchObject({ resource: 'posts' });

    service.onModuleDestroy();
  });

  it('emits settings resource when notify("settings") is called', async () => {
    const service = new ContentEventsService();
    const nextEventPromise = firstValueFrom(service.stream(60_000).pipe(take(1)));

    service.notify('settings');

    const event = await nextEventPromise;
    expect(event.data).toMatchObject({ resource: 'settings' });

    service.onModuleDestroy();
  });

  it('emits banners resource when notify("banners") is called', async () => {
    const service = new ContentEventsService();
    const nextEventPromise = firstValueFrom(service.stream(60_000).pipe(take(1)));

    service.notify('banners');

    const event = await nextEventPromise;
    expect(event.data).toMatchObject({ resource: 'banners' });

    service.onModuleDestroy();
  });

  it('emits about resource when notify("about") is called', async () => {
    const service = new ContentEventsService();
    const nextEventPromise = firstValueFrom(service.stream(60_000).pipe(take(1)));

    service.notify('about');

    const event = await nextEventPromise;
    expect(event.data).toMatchObject({ resource: 'about' });

    service.onModuleDestroy();
  });

  it('emits careers resource when notify("careers") is called', async () => {
    const service = new ContentEventsService();
    const nextEventPromise = firstValueFrom(service.stream(60_000).pipe(take(1)));

    service.notify('careers');

    const event = await nextEventPromise;
    expect(event.data).toMatchObject({ resource: 'careers' });

    service.onModuleDestroy();
  });
});
