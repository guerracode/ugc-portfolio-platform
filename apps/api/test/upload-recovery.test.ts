import { describe,it,expect,vi } from 'vitest';
import { sendPartWithRecovery,completeWithRecovery,type UploadAcknowledgement } from '@ugc/shared';
const state=(value:Partial<UploadAcknowledgement>={}):UploadAcknowledgement=>({state:'pending',nextPart:1,expiresAt:200,size:68,...value});
const pause=async()=>{};
describe('bounded client upload recovery',()=>{
  it('does not resend a part when only the acknowledgement was lost',async()=>{
    const send=vi.fn().mockRejectedValue(new Error('lost response'));
    await sendPartWithRecovery(1,send,{inspect:async()=>state({nextPart:2}),pause,now:()=>100});expect(send).toHaveBeenCalledTimes(1);
  });
  it('retries a connection failure before the part was committed',async()=>{
    const send=vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    await sendPartWithRecovery(1,send,{inspect:async()=>state(),pause,now:()=>100});expect(send).toHaveBeenCalledTimes(2);
  });
  it('polls an in-flight writer instead of overwriting it',async()=>{
    const send=vi.fn().mockRejectedValue(new Error('busy'));
    const inspect=vi.fn().mockResolvedValueOnce(state({state:'writing'})).mockResolvedValueOnce(state({nextPart:2}));
    await sendPartWithRecovery(1,send,{inspect,pause,now:()=>100});expect(send).toHaveBeenCalledTimes(1);
  });
  it.each([state({state:'failed'}),state({state:'deleting'}),state({expiresAt:99})])('does not retry a failed or expired authorization %#',async s=>{
    const send=vi.fn().mockRejectedValue(new Error('lost'));await expect(sendPartWithRecovery(1,send,{inspect:async()=>s,pause,now:()=>100})).rejects.toThrow();expect(send).toHaveBeenCalledTimes(1);
  });
  it('accepts a completion acknowledgement recovered from ready state',async()=>{
    const complete=vi.fn().mockRejectedValue(new Error('lost'));await completeWithRecovery(complete,{inspect:async()=>state({state:'ready'}),pause});expect(complete).toHaveBeenCalledTimes(1);
  });
  it('bounds polling if completion remains uncertain',async()=>{
    const complete=vi.fn().mockRejectedValue(new Error('lost')),inspect=vi.fn().mockResolvedValue(state({state:'completing'}));
    await expect(completeWithRecovery(complete,{inspect,pause,now:()=>100})).rejects.toThrow('pendiente');expect(complete).toHaveBeenCalledTimes(1);expect(inspect).toHaveBeenCalledTimes(5);
  });
});
