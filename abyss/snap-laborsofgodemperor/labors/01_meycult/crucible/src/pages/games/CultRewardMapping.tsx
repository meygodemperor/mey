import { useParams } from "react-router-dom";
import { useGameStore } from "@/stores/gameStore";
import { useCultStore } from "@/stores/cultStore";
import { PageShell } from "@/components/crucible/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";

interface CultRewards {
  [cultId: string]: {
    [tier: number]: string[];
  };
}

export function CultRewardMapping() {
  const { slug } = useParams<{ slug: string }>();
  const game = useGameStore((s) => s.games.find((g) => g.slug === slug));
  const cults = useCultStore((s) => s.cults);
  const [rewards, setRewards] = useState<CultRewards>({});

  if (!game) {
    return (
      <PageShell
        title="Cult Reward Mapping"
        description="Game not found."
        actions={undefined}
      >
        <div>Game not found.</div>
      </PageShell>
    );
  }

  function getCultRewards(cultId: string, tier: number): string {
    return rewards[cultId]?.[tier]?.join(", ") ?? "";
  }

  function setCultReward(cultId: string, tier: number, value: string) {
    setRewards((prev) => ({
      ...prev,
      [cultId]: {
        ...prev[cultId],
        [tier]: value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
    }));
  }

  const tiers = [1, 2, 3, 4];

  return (
    <PageShell
      title="Cult Reward Mapping"
      description={`Reward tiers for ${game.name}`}
      actions={
        <Button onClick={() => console.log("Saved rewards:", rewards)}>
          Save Rewards
        </Button>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-heading">
            Per-Cult Reward Tiers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {(cults.length > 0 ? cults : [
              { id: "driftless", name: "The Driftless", primaryColor: "#a8d8ea" },
              { id: "leviathan", name: "Leviathan", primaryColor: "#2e86ab" },
              { id: "masonry", name: "The Masonry", primaryColor: "#8b7355" },
              { id: "recurrence", name: "The Recurrence", primaryColor: "#e63946" },
            ] as Array<{ id: string; name: string; primaryColor: string }>).map((cult) => (
              <div key={cult.id}>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: cult.primaryColor }}
                  />
                  <h3 className="font-heading text-base">{cult.name}</h3>
                </div>
                <div className="grid grid-cols-4 gap-4">
                  {tiers.map((tier) => (
                    <div
                      key={tier}
                      className="p-3 rounded border border-border bg-muted/20"
                    >
                      <Label className="text-xs font-heading uppercase tracking-wider text-muted-foreground">
                        Tier {tier}
                      </Label>
                      <Input
                        value={getCultRewards(cult.id, tier)}
                        onChange={(e) =>
                          setCultReward(cult.id, tier, e.target.value)
                        }
                        placeholder="Item names..."
                        className="mt-1 text-sm"
                      />
                    </div>
                  ))}
                </div>
                <Separator className="mt-4" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}
