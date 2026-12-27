/* Inference from scikit-learn fits. Inputs are normalized coordinates. */
(() => {
  function predict(data,params,mask,model) {
    if(model==='logit'){
      const [a,b,c]=params[mask].logit;
      return (x,y)=>Number(a*x+b*y+c>0);
    }
    if(model==='tree'){
      const root=params[mask].tree;
      return (x,y)=>{
        let branch=root;
        while(Array.isArray(branch)){
          const value=Math.fround(branch[0]===0?x:y);
          branch=branch[value<=branch[1]?2:3];
        }
        return branch;
      };
    }
    const rows=[...data.free,...data.probes.filter((point,i)=>mask&(1<<i))];
    return (x,y)=>{
      let best=Infinity, label=0;
      for(let j=0;j<rows.length;j++){
        const point=rows[j];
        const distance=(point[0]-x)**2+(point[1]-y)**2;
        if(distance<best){best=distance;label=point[2]}
      }
      return label;
    };
  }
  function evaluate(rows,predictions) {
    const totals=[0,0],correct=[0,0];
    rows.forEach((point,i)=>{
      const actual=point[2];totals[actual]++;
      if(actual===predictions[i])correct[actual]++;
    });
    // Both recalls share one integer denominator. Round only once, ties to even.
    const [n0,n1]=totals, [c0,c1]=correct;
    if(!n0||!n1)throw Error('Both classes must be present');
    const N=5000*(c0*n1+c1*n0), D=n0*n1;
    const q=Math.floor(N/D), twice=2*(N%D);
    const score=q+Number(twice>D||(twice===D&&q%2===1));
    return {score,totals,correct};
  }
  window.LRModel={predict,evaluate};
})();
