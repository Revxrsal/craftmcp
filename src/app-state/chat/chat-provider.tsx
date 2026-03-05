import { createActor } from 'xstate';
import { chatMachine } from '@/app-state/chat/chat-machine';

export const chatActor = createActor(chatMachine);

chatActor.start();
