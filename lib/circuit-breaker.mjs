export class CircuitOpenError extends Error {constructor(){super('Dependency temporarily unavailable');this.name='CircuitOpenError';}}
export function createBreaker({threshold=3,cooldownMs=30000,now=Date.now}={}){
 let failures=0,openedUntil=0,probe=false,generation=0;
 return {
  state(){return openedUntil?(now()<openedUntil?'open':'half-open'):'closed';},
  /** @template T @param {()=>Promise<T>} operation @param {(result:T)=>boolean} [isFailure] @param {boolean} [canProbe] */
  async run(operation,isFailure=()=>false,canProbe=true){
   const time=now();let half=false;
   if(openedUntil){
    if(time<openedUntil||probe||!canProbe)throw new CircuitOpenError();
    probe=true;half=true;
   }
   const epoch=generation;
   const fail=()=>{if(epoch!==generation)return;if(half||++failures>=threshold){openedUntil=now()+cooldownMs;generation++;failures=0;probe=false;}};
   const success=()=>{if(epoch!==generation)return;failures=0;if(half){openedUntil=0;probe=false;generation++;}};
   try{const result=await operation();if(isFailure(result))fail();else success();return result;}
   catch(error){fail();throw error;}
   finally{if(half&&epoch===generation)probe=false;}
  }
 };
}
